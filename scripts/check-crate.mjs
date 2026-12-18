// Test the built site in a real browser, with local files and no outbound traffic.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const origin = "https://crate.test";
const errors = [];
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: "chrome" });

async function fixture(options = {}) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    ...options
  });
  page.setDefaultTimeout(4000);
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    let file = url.pathname.slice(1);
    if (!file || file.endsWith("/")) file += "index.html";
    if (!/^(?:index\.html|app\.js|styles\.css|(?:en|album|single|assets)\/.*)$/.test(file)) {
      errors.push(file);
      return route.abort();
    }
    await route.fulfill({ path: path.join(root, file) });
  });
  await page.goto(origin);
  return page;
}

async function audit(page, view) {
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ path: axe });
  const failures = await page.evaluate(async () => {
    const panel = document.querySelector("#crate-dialog");
    if (panel.open) await Promise.all(panel.getAnimations().map(animation => animation.finished));
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }
    });
    return result.violations.map(v => [v.id, ...v.nodes.map(n => n.target)]);
  });
  assert.deepEqual(failures, [], view + " accessibility: " + JSON.stringify(failures));
}

async function verifyCatalog(page) {
  const catalog = JSON.parse(await page.textContent("#mrc-sota-catalog"));
  const title = page.locator("#record-title");
  const modal = page.locator("#crate-dialog");
  const reader = page.locator("#record-reader");
  const key = k => page.keyboard.press(k);
  const atTitle = r => page.waitForFunction(
    name => document.querySelector("#record-title").textContent === name, r.title);
  const releases = catalog.releases;
  const first = releases[0];
  const last = releases.at(-1);
  const scrub = page.locator("#crate-scrub");
  const assertEdge = async (record, newest) => {
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await title.textContent(), record.title);
    assert.equal(await page.isDisabled("#crate-prev"), newest);
    assert.equal(await page.isDisabled("#crate-next"), !newest);
    assert.equal(await scrub.inputValue(), newest ? "1" : await scrub.getAttribute("max"));
    const sides = await page.locator(".record-sleeve:not(.selected, [hidden])")
      .evaluateAll(nodes => nodes.map(n => n.style.getPropertyValue("--side")));
    assert.ok(sides.every(side => side === (newest ? "1" : "-1")), "No sleeves past the end");
  };
  const album = releases.find(r => r.songs.length > 1);
  await audit(page, "crate");
  const dates = releases.map(r => r.released);
  assert.deepEqual(dates, [...dates].sort().reverse(), "Release date order");
  await key("ArrowLeft");
  await assertEdge(first, true);
  for (const release of releases) {
    for (const item of [release, ...release.songs]) {
      if (item.description) assert.ok(item.descriptionEn?.trim(), "Missing English notes for " + item.slug);
    }
    await atTitle(release);
    assert.ok((await page.textContent("#record-meta")).includes(release.released.replaceAll("-", ".")));
    assert.equal(await page.getAttribute(".selected img", "src"), release.cover800);
    assert.deepEqual(
      await page.locator("#record-outlets a").evaluateAll(as => as.map(a => a.getAttribute("href"))),
      release.links.map(link => link.url)
    );
    await key("ArrowRight");
  }
  await assertEdge(last, false);
  await page.mouse.move(400, 300);
  await page.mouse.wheel(0, 900);
  await assertEdge(last, false);
  await page.click("#crate-prev");
  await atTitle(releases.at(-2));
  await page.click("#crate-next");
  await atTitle(last);
  await key("Home");
  await atTitle(first);
  await page.mouse.wheel(0, -900);
  await assertEdge(first, true);
  await page.locator(".record-sleeve").nth(1).click();
  await atTitle(releases[1]);
  await page.mouse.wheel(0, -100);
  await atTitle(first);
  await page.locator("#crate-scrub").press("End");
  await atTitle(releases.at(-1));
  await page.locator("#crate-scrub").press("Home");
  await atTitle(first);
  for (let i = 0; i < releases.indexOf(album); i++) {
    await page.click("#crate-next");
    await atTitle(releases[i + 1]);
  }
  await page.click(".record-sleeve.selected");
  await reader.waitFor();
  assert.equal(await modal.isVisible(), false);
  assert.equal(await page.locator(".crate-track").evaluate(node => node.getAnimations().length), 0,
    "Reduced motion should open directly");
  await audit(page, "album");
  assert.equal(await reader.locator(".song-row").count(), album.songs.length);
  await reader.locator(".song-toggle").last().click();
  assert.equal(await reader.locator(".expanded .outlet").count(), album.songs.at(-1).links.length);
  await key("ArrowRight");
  const next = releases[releases.indexOf(album) + 1];
  await atTitle(next);
  assert.equal(new URL(page.url()).hash, "#crate:" + next.slug);
  await page.goBack();
  await reader.waitFor({ state: "hidden" });
  await atTitle(next);
  const groups = [
    ["全部", releases],
    ["专辑与 EP", releases.filter(r => ["Album", "EP"].includes(r.releaseType))],
    ["单曲", releases.filter(r => r.releaseType === "Single")]
  ];
  const tabs = page.locator("#crate-formats button");
  assert.equal(await tabs.count(), groups.length);
  await page.click("#crate-home");
  for (const [index, [name, records]] of groups.entries()) {
    const tab = tabs.nth(index);
    assert.equal(await tab.textContent(), name + " " + records.length);
    await tab.click();
    assert.equal(await tab.getAttribute("aria-pressed"), "true");
    assert.equal(await page.getAttribute("#crate-scrub", "max"), String(records.length));
    await key("ArrowLeft");
    await assertEdge(records[0], true);
    if (index > 0) {
      for (const record of records.slice(1)) {
        await key("ArrowRight");
        await atTitle(record);
      }
    } else await key("End");
    await atTitle(records.at(-1));
    await key("ArrowRight");
    await assertEdge(records.at(-1), false);
  }
  await page.click("#crate-home");
  await key("Control+k");
  await modal.waitFor();
  await audit(page, "search");
  for (const [name, records] of [...groups].reverse()) {
    await page.locator(".search-filters").getByText(name, { exact: true }).click();
    assert.equal(await page.locator(".search-result").count(), records.flatMap(r => r.songs).length);
  }
  await page.locator("#catalog-query").focus();
  assert.equal(await page.locator(".search-result").count(), releases.flatMap(r => r.songs).length);
  await key("ArrowUp");
  assert.equal(await page.locator(".search-result").first().getAttribute("aria-selected"), "true");
  const target = album.songs.at(-1);
  await page.fill("#catalog-query", target.title);
  await key("Enter");
  await page.locator(".song-row.expanded").waitFor();
  assert.equal(await page.textContent(".expanded .song-link"), target.fullTitle);
  assert.ok(await page.locator(".expanded").evaluate(row => row.getBoundingClientRect().bottom <= innerHeight));
  await key("Escape");
  await page.locator("#catalog-query").waitFor();
  assert.equal(await page.inputValue("#catalog-query"), target.title);
  await key("Escape");
  await modal.waitFor({ state: "hidden" });
  await page.click("#crate-bio");
  await audit(page, "artist");
  await key("Escape");
  await modal.waitFor({ state: "hidden" });
  assert.equal(await tabs.first().getAttribute("aria-pressed"), "true");
  await page.goto(origin + "/#crate:" + releases.at(-1).slug);
  await reader.waitFor();
  await atTitle(releases.at(-1));
  await key("ArrowRight");
  await assertEdge(last, false);
  assert.equal(new URL(page.url()).hash, "#crate:" + last.slug);
  await key("Escape");
  await reader.waitFor({ state: "hidden" });
  await atTitle(releases.at(-1));
  await page.click("#crate-home");
  console.log("Date order, navigation limits, platform links, search, history, release types and desktop accessibility passed.");
}

async function verifyLayout(page) {
  const sizes = [[320,568], [375,667], [390,844], [568,320], [844,390], [768,1024],
    [820,690], [1024,768], [1280,720], [1440,900], [1920,1080]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const issues = await page.evaluate(async () => {
      const $ = selector => document.querySelector(selector);
      const rect = selector => $(selector).getBoundingClientRect();
      const problems = [];
      const count = Number($("#crate-scrub").max);
      $("#crate-home").click();
      for (let i = 0; i < count; i++) {
        await new Promise(requestAnimationFrame);
        if (Number($("#crate-scrub").value) !== i + 1) problems.push("Skipped record " + (i + 1));
        const cover = rect(".selected .sleeve-face");
        const label = rect("#record-title");
        const header = rect(".crate-header");
        const actions = rect(".record-actions");
        const tools = rect(".crate-tools");
        const brand = rect(".artist-home");
        if (cover.top < header.bottom || cover.bottom > label.top ||
            brand.right > tools.left || tools.right > innerWidth ||
            Math.abs(label.left + label.width / 2 - innerWidth / 2) > 2 ||
            actions.bottom > innerHeight || rect("#record-details").left < 0 ||
            rect("#record-outlets").right > innerWidth || document.body.scrollWidth > innerWidth) {
          problems.push($("#record-title").textContent);
        }
        $("#crate-next").click();
      }
      $("#crate-home").click();
      return problems;
    });
    assert.deepEqual(issues, [], width + "x" + height + ": " + issues.join(", "));
  }
  console.log("All releases fit at " + sizes.length + " viewport sizes.");
}

async function verifyTouch() {
  const page = await fixture({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "no-preference" });
  const client = await page.context().newCDPSession(page);
  const touch = (type, x) => client.send("Input.dispatchTouchEvent", {
    type, touchPoints: type === "touchEnd" ? [] : [{ x, y: 360, id: 1 }]
  });
  await touch("touchStart", 120);
  for (let x = 140; x <= 300; x += 20) await touch("touchMove", x);
  assert.equal(await page.inputValue("#crate-scrub"), "1");
  // A single reverse swipe must work even after pushing far beyond the first sleeve.
  for (let x = 285; x >= 210; x -= 15) await touch("touchMove", x);
  await touch("touchEnd");
  await page.waitForFunction(() => document.querySelector("#crate-scrub").value === "2");
  assert.equal(await page.isVisible("#crate-dialog"), false);
  await page.locator("#record-title").tap();
  await page.locator("#record-reader").waitFor();
  await audit(page, "mobile detail");
  assert.ok(await page.evaluate(() => {
    const box = q => document.querySelector(q).getBoundingClientRect();
    return box("#record-reader").top >= box(".record-identity").bottom &&
      box(".selected").bottom < box("#record-title").top;
  }));
  await page.locator(".crate-main").evaluate(node => { node.scrollTop = node.scrollHeight; });
  const last = await page.locator("#record-reader a.outlet").last().boundingBox();
  assert.ok(last.y + last.height <= (await page.locator(".crate-nav").boundingBox()).y,
    "Bottom controls must not cover the last platform");
  await page.locator("#crate-fold").tap();
  await page.locator("#record-reader").waitFor({ state: "hidden" });
  assert.equal(await page.inputValue("#crate-scrub"), "2");
  await page.locator("#crate-search").tap();
  await page.fill("#catalog-query", "雪");
  await page.locator(".search-result").first().tap();
  await page.locator(".record-layout").waitFor();
  await page.locator("#crate-fold").tap();
  await page.locator("#record-reader").waitFor({ state: "hidden" });
  console.log("Swipe, tap, Chinese search, inline mobile layout and accessibility passed.");
}

async function verifyDetails(page) {
  const { releases, languages } = JSON.parse(await page.textContent("#mrc-sota-catalog"));
  const lang = await page.getAttribute("html", "lang") === "en" ? "en" : "zh";
  for (const [width, height] of [[1366, 768], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.click("#crate-home");
    await page.click("#record-details");
    for (const release of releases) {
      const result = await page.evaluate(() => {
        const panel = document.querySelector("#record-reader");
        const scroller = panel.querySelector(".panel-scroll");
        const urls = root => [...root.querySelectorAll("a.outlet")].map(a => a.getAttribute("href"));
        const songs = [...panel.querySelectorAll(".song-row")].map(row => {
          row.querySelector(".song-toggle").click();
          return urls(row);
        });
        return {
          title: document.querySelector("#record-title").textContent,
          languages: [...panel.querySelectorAll(".track-label .audio-language")].map(node => node.textContent),
          links: urls(panel.querySelector(".album-outlets")),
          fits: panel.clientWidth >= innerWidth * (innerWidth < 720 ? 1 : 0.49) &&
            scroller.scrollWidth <= scroller.clientWidth && panel.scrollWidth <= innerWidth,
          songs
        };
      });
      assert.deepEqual(result, {
        title: release.title,
        languages: release.songs.length > 1 ? release.songs.map(s => languages[s.language][lang]) : [],
        links: release.links.map(l => l.url),
        fits: true,
        songs: release.songs.length > 1 ? release.songs.map(s => s.links.map(l => l.url)) : []
      }, release.title + " at " + width);
      await page.keyboard.press("ArrowRight");
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    assert.equal(await page.textContent("#record-title"), releases.at(-1).title);
    await page.keyboard.press("Escape");
    await page.locator("#record-reader").waitFor({ state: "hidden" });
  }
  console.log("All recording languages and individual track destinations passed at desktop and mobile sizes.");
}

async function verifyMotion() {
  const page = await fixture({ reducedMotion: "no-preference" });
  const reader = page.locator("#record-reader");
  const settle = () => page.waitForFunction(() =>
    !document.querySelector(".crate-track").getAnimations().length);
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(() => {
      const cover = document.querySelector(".selected .sleeve-face");
      const track = document.querySelector(".crate-track");
      const from = cover.getBoundingClientRect();
      document.querySelector("#record-title").click();
      const motion = track.getAnimations()[0];
      if (!motion) return { animated: false };
      motion.pause();
      const sample = progress => {
        motion.currentTime = motion.effect.getTiming().duration * progress;
        return cover.getBoundingClientRect();
      };
      const start = sample(0), mid = sample(.3), end = sample(1);
      motion.finish();
      const axis = innerWidth < 720 ? "top" : "left";
      return {
        animated: true,
        sameCover: cover === document.querySelector(".selected .sleeve-face"),
        aligned: ["top", "left", "width"].every(key => Math.abs(from[key] - start[key]) < 2),
        continuous: start[axis] > mid[axis] && mid[axis] > end[axis]
      };
    });
    assert.deepEqual(result, { animated: true, sameCover: true, aligned: true, continuous: true },
      "Cover continuity at " + width + ": " + JSON.stringify(result));
    await page.keyboard.press("Escape");
    await reader.waitFor({ state: "hidden" });
    await settle();
    await page.click("#record-details");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("#crate-browser").classList.contains("reading"));
    await page.evaluate(() => document.querySelector("#record-title").click());
    await settle();
    assert.equal(await reader.isVisible(), true);
    assert.equal(await page.getAttribute("#record-title", "aria-expanded"), "true");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.querySelector("#crate-scrub").value === "3");
    await page.goBack();
    await reader.waitFor({ state: "hidden" });
    await settle();
    assert.equal(await page.inputValue("#crate-scrub"), "3");
    await page.click("#crate-home");
  }
  await page.close();
  console.log("Opening geometry, interrupted transitions, rapid flipping and Back passed.");
}

async function verifyEnglish() {
  const page = await fixture();
  const label = () => page.textContent("#record-meta .audio-language");
  // Exercise the mixed-language album even when a newer release leads the crate.
  await page.locator("#crate-formats button").nth(1).click();
  await page.goto(origin + "/#crate:cold-smoke-warm-blood");
  await page.locator(".song-toggle").nth(3).click();
  await page.click("#crate-language");
  assert.equal(await page.getAttribute("html", "lang"), "en");
  assert.equal(await page.textContent('#crate-formats [aria-pressed="true"]'), "Albums & EPs " + await page.getAttribute("#crate-scrub", "max"));
  assert.equal(await label(), "Mandarin / English / Instrumental");
  assert.equal(await page.textContent(".expanded .audio-language"), "Instrumental");
  assert.match(page.url(), /\/en\/#crate:cold-smoke-warm-blood$/);
  await audit(page, "English details");
  await page.keyboard.press("Escape");
  await page.locator("#record-reader").waitFor({ state: "hidden" });
  await page.reload();
  assert.equal(await page.getAttribute("html","lang"), "en");
  await audit(page, "English crate");
  await page.click("#crate-search");
  await audit(page, "English search");
  for (const [query, expected] of [["Japanese", "Japanese"], ["英文", "English"],
    ["纯音乐", "Instrumental"], ["普通话", "Mandarin"]]) {
    await page.fill("#catalog-query", query);
    const tags = await page.locator(".search-result .audio-language").allTextContents();
    assert.ok(tags.length > 0 && tags.every(tag => tag === expected), query);
  }
  await page.fill("#catalog-query", "Vashon 日语");
  await page.keyboard.press("Enter");
  assert.equal(await page.textContent(".expanded .audio-language"), "Japanese");
  await page.click("#crate-language");
  assert.equal(await page.textContent(".expanded .audio-language"), "日语");
  await page.keyboard.press("Escape");
  await page.locator("#catalog-query").waitFor();
  assert.equal(await page.inputValue("#catalog-query"), "Vashon 日语");
  await page.goto(origin + "/en/");
  await page.click("#crate-bio");
  await audit(page, "English bio");
  await page.keyboard.press("Escape");
  await page.locator("#crate-dialog").waitFor({state: "hidden"});
  await verifyLayout(page);
  await verifyDetails(page);
  await page.goto(origin + "/en/album/20cm/");
  assert.match(await page.textContent("#song-meta"), /Mandarin/);
  await page.click(".language-switch");
  assert.equal(page.url(), origin + "/album/20cm/");
  assert.match(await page.textContent("#song-meta"), /普通话/);
  await page.close();
  console.log("English routes, language preferences, recording filters and context passed.");
}

try {
  const desktop = await fixture();
  await verifyCatalog(desktop);
  await verifyLayout(desktop);
  await verifyDetails(desktop);
  await verifyMotion();
  await verifyTouch();
  await verifyEnglish();
  const fallback = await fixture({ javaScriptEnabled: false });
  assert.ok(await fallback.isVisible("#release-grid"));
  await fallback.goto(origin + "/en/");
  assert.ok(await fallback.isVisible("#release-grid"));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
