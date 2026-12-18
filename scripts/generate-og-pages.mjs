import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { bio, notes, quotes, songNotes } from "./english.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, "..");
const siteDataPath = path.join(rootDir, "site-data.js");
const context = { window: {} };

vm.runInNewContext(fs.readFileSync(siteDataPath, "utf8"), context, {
  filename: siteDataPath
});

const site = context.window.MRC_SITE;
const recordingCount = site.tracks.reduce((count, track) => count + track.trackCount, 0);
const languages = {
  "zh-Hans": { zh: "普通话", en: "Mandarin" },
  en: { zh: "英语", en: "English" },
  ja: { zh: "日语", en: "Japanese" },
  zxx: { zh: "纯音乐", en: "Instrumental" },
  und: { zh: "语种未注明", en: "Language not listed" }
};
const enTracks = site.tracks.map(track => ({
  ...track,
  en: true,
  description: notes[track.slug] || "",
  trackDescriptions: trackNamesFor(track).map((_, i) => songNotes[songSlug(track, i)] || ""),
  trackVersions: track.trackVersions?.map((_, i) => languages[track.trackLanguages[i]].en + " version")
}));

function recordingLanguage(track, index) {
  const codes = index == null ? new Set(track.trackLanguages || ["und"]) : [track.trackLanguages?.[index] || "und"];
  return Array.from(codes, code => languages[code][track.en ? "en" : "zh"]).join(track.en ? " / " : "、");
}

function languageTag(track, index) {
  return `<span class="audio-language">${escapeHtml(recordingLanguage(track, index))}</span>`;
}

function alternateLinks(url) {
  const original = new URL(url).pathname.replace(/^\/en\//, "/");
  return ["zh-Hans", "en", "x-default"].map(lang =>
    `<link rel="alternate" hreflang="${lang}" href="${absoluteUrl(lang === "en" ? "/en" + original : original)}">`
  ).join("\n    ");
}
const baseUrl = site.baseUrl || "https://mediumrarecode.com/";
const homeUrl = absoluteUrl("");
const ogDir = path.join(rootDir, "assets", "og");
const optimizedDir = path.join(rootDir, "assets", "optimized");
const optimizedCoverDir = path.join(rootDir, "assets", "covers", "optimized");
const brandLogoPath = path.join(rootDir, "assets", "medium-rare-code-logo-2026.png");
const faviconPath = path.join(rootDir, "assets", "favicon-48-2026.png");
const appleTouchIconPath = path.join(rootDir, "assets", "apple-touch-icon-2026.png");
const artistId = homeUrl + "#artist";
const assetVersion = createHash("sha256")
  .update(fs.readFileSync(path.join(rootDir, "styles.css")))
  .update(fs.readFileSync(path.join(rootDir, "app.js")))
  .update(fs.readFileSync(siteDataPath))
  .digest("hex")
  .slice(0, 12);

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanDescription(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function truncate(value, maxLength = 158) {
  const text = cleanDescription(value);
  if (text.length <= maxLength) {
    return text;
  }
  return text.slice(0, maxLength - 1).trimEnd() + "…";
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function releaseTypeLabel(type) {
  const labels = {
    Single: "单曲",
    EP: "EP",
    Album: "专辑"
  };
  return labels[type] || type;
}

function formatDate(value) {
  const [year, month, day] = String(value || "").split("-").map(Number);
  if (!year || !month || !day) {
    return String(value || "");
  }
  return `${year}年${month}月${day}日`;
}

function pairedTitle(english, chinese) {
  return chinese ? english + "（" + chinese + "）" : english;
}

function releaseTitle(track) {
  if (track.en) return track.title;
  return pairedTitle(track.title, track.titleZh);
}

function trackNamesFor(track) {
  return track.trackNames && track.trackNames.length ? track.trackNames : [track.title];
}

function slugify(value) {
  const slug = String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "track";
}

function baseSongSlug(track, index) {
  const explicit = track.songSlugs && track.songSlugs[index];
  return slugify(explicit || trackNamesFor(track)[index] || track.title);
}

function songSlug(track, index) {
  const base = baseSongSlug(track, index);
  const firstIndex = trackNamesFor(track).findIndex((name, itemIndex) => {
    return name && baseSongSlug(track, itemIndex) === base;
  });
  return firstIndex === index ? base : base + "-" + String(index + 1);
}

function songTitle(track, index) {
  const title = pairedTitle(trackNamesFor(track)[index], !track.en && track.trackNamesZh?.[index]);
  return track.trackVersions?.[index] ? title + " · " + track.trackVersions[index] : title;
}

function releaseDescription(track) {
  if (track.en) return truncate(`${track.title} by medium rare code. ${track.genre} · ${track.releaseType} · ${recordingLanguage(track)}. Released ${track.released}. ${cleanDescription(track.description)}`);
  const facts = `${releaseTitle(track)} 是 ${site.artistName} 于 ${formatDate(
    track.released
  )}发行的${releaseTypeLabel(track.releaseType)}，曲风为 ${track.genre}。`;
  return truncate(track.description ? facts + " " + cleanDescription(track.description) : facts);
}

function songDescription(track, index) {
  const title = songTitle(track, index);
  if (track.en) {
    const intro = `${title} is track ${index + 1} on ${track.title} by medium rare code. ${recordingLanguage(track, index)} · ${track.genre} · ${track.released}.`;
    return truncate([intro, track.trackDescriptions[index]].filter(Boolean).join(" "));
  }
  if (track.trackDescriptions?.[index]) {
    return truncate(`${title}，${site.artistName} 于 ${formatDate(track.released)}发行。${track.trackDescriptions[index]}`);
  }
  if (track.trackCount === 1 && track.description) {
    return truncate(
      `${title} 是 ${site.artistName} 于 ${formatDate(track.released)}发行的作品。${cleanDescription(
        track.description
      )}`
    );
  }
  return truncate(
    `${title} 是 ${site.artistName} 收录于《${releaseTitle(track)}》的第 ${
      index + 1
    } 首作品，发行于 ${formatDate(track.released)}，曲风为 ${track.genre}。`
  );
}

function releasePath(track) {
  return (track.en ? "en/" : "") + "album/" + encodeURIComponent(track.slug) + "/";
}

function singlePath(track, index) {
  if (track.trackCount === 1) {
    return releasePath(track);
  }
  return standaloneSinglePath(track, index);
}

function standaloneSinglePath(track, index) {
  return (
    (track.en ? "en/single/" : "single/") +
    encodeURIComponent(track.slug) +
    "/" +
    encodeURIComponent(songSlug(track, index)) +
    "/"
  );
}

function absoluteUrl(pathname) {
  return new URL(pathname, baseUrl).toString();
}

function youtubeIdFor(track, index) {
  return track.youtubeIds && track.youtubeIds[index] ? String(track.youtubeIds[index]).trim() : "";
}

function youtubeEmbedUrl(videoId) {
  return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId);
}

function imageInfo(relativePath) {
  const fallback = site.banner;
  const target = relativePath || fallback;
  const bytes = fs.readFileSync(path.join(rootDir, target));

  if (bytes[0] === 0x89 && bytes.toString("ascii", 1, 4) === "PNG") {
    return {
      height: bytes.readUInt32BE(20),
      mime: "image/png",
      path: target,
      width: bytes.readUInt32BE(16)
    };
  }

  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }

      const marker = bytes[offset + 1];
      offset += 2;

      if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        continue;
      }

      const length = bytes.readUInt16BE(offset);
      if (
        marker === 0xc0 ||
        marker === 0xc1 ||
        marker === 0xc2 ||
        marker === 0xc3 ||
        marker === 0xc5 ||
        marker === 0xc6 ||
        marker === 0xc7 ||
        marker === 0xc9 ||
        marker === 0xca ||
        marker === 0xcb ||
        marker === 0xcd ||
        marker === 0xce ||
        marker === 0xcf
      ) {
        return {
          height: bytes.readUInt16BE(offset + 3),
          mime: "image/jpeg",
          path: target,
          width: bytes.readUInt16BE(offset + 5)
        };
      }
      offset += length;
    }
  }

  throw new Error("Unsupported image format: " + target);
}

function parseLengthSeconds(value) {
  const parts = String(value || "")
    .split(":")
    .map((part) => Number(part));
  if (!parts.length || parts.some((part) => !Number.isFinite(part))) {
    return "";
  }
  return String(parts.reduce((total, part) => total * 60 + part, 0));
}

function runSips(args) {
  execFileSync("sips", args, { stdio: "ignore" });
}

function optimizedCoverPath(track, width) {
  return `assets/covers/optimized/${track.slug}-${width}.webp`;
}

async function generateResponsiveImage(source, output, maxDimension, quality) {
  await sharp(source)
    .rotate()
    .resize({
      width: maxDimension,
      height: maxDimension,
      fit: "inside",
      withoutEnlargement: true
    })
    .webp({ effort: 5, quality })
    .toFile(output);
}

async function generateOptimizedAssets() {
  fs.rmSync(optimizedDir, { force: true, recursive: true });
  fs.rmSync(optimizedCoverDir, { force: true, recursive: true });
  fs.mkdirSync(optimizedDir, { recursive: true });
  fs.mkdirSync(optimizedCoverDir, { recursive: true });

  await Promise.all(
    site.tracks.flatMap((track) => {
    const source = path.join(rootDir, track.cover || site.banner);
      return [
        generateResponsiveImage(
          source,
          path.join(rootDir, optimizedCoverPath(track, 160)),
          160,
          68
        ),
        generateResponsiveImage(
          source,
          path.join(rootDir, optimizedCoverPath(track, 480)),
          480,
          72
        ),
        generateResponsiveImage(
          source,
          path.join(rootDir, optimizedCoverPath(track, 800)),
          800,
          76
        )
      ];
    })
  );

  const banner = path.join(rootDir, site.banner);
  await Promise.all([
    generateResponsiveImage(
      banner,
      path.join(optimizedDir, "background-2026-960.webp"),
      960,
      72
    ),
    generateResponsiveImage(
      banner,
      path.join(optimizedDir, "background-2026-1600.webp"),
      1600,
      76
    ),
    sharp(brandLogoPath)
      .resize(80, 80)
      .webp({ quality: 80 })
      .toFile(path.join(optimizedDir, "brand-80.webp")),
    sharp(brandLogoPath)
      .resize(48, 48)
      .png({ compressionLevel: 9 })
      .toFile(faviconPath),
    sharp(brandLogoPath)
      .resize(180, 180)
      .png({ compressionLevel: 9 })
      .toFile(appleTouchIconPath)
  ]);
}

function ogImagePath(slug) {
  return "assets/og/" + slug + ".jpg";
}

function generateHomeOgImage(tmpDir) {
  const output = path.join(rootDir, ogImagePath("home"));
  const temp = path.join(tmpDir, "home.jpg");
  runSips(["-Z", "1200", path.join(rootDir, site.banner), "--out", temp]);
  runSips(["-c", "630", "1200", temp, "--out", output]);
}

function generateReleaseOgImage(track, tmpDir) {
  const output = path.join(rootDir, ogImagePath(track.slug));
  const temp = path.join(tmpDir, track.slug + ".jpg");
  runSips(["-Z", "630", path.join(rootDir, track.cover || site.banner), "--out", temp]);
  runSips(["-p", "630", "1200", "--padColor", "070909", temp, "--out", output]);
}

function generateOgImages() {
  fs.rmSync(ogDir, { force: true, recursive: true });
  fs.mkdirSync(ogDir, { recursive: true });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mrc-og-"));
  try {
    generateHomeOgImage(tmpDir);
    site.tracks.forEach((track) => {
      generateReleaseOgImage(track, tmpDir);
    });
  } finally {
    fs.rmSync(tmpDir, { force: true, recursive: true });
  }
}

function meta(property, content) {
  if (!content) {
    return "";
  }
  return `    <meta property="${property}" content="${escapeHtml(content)}">\n`;
}

function nameMeta(name, content) {
  if (!content) {
    return "";
  }
  return `    <meta name="${name}" content="${escapeHtml(content)}">\n`;
}

function jsonLdScript(value, indent = "    ") {
  const json = JSON.stringify(value, null, 2).replace(/</g, "\\u003c");
  return `${indent}<script type="application/ld+json">\n${json
    .split("\n")
    .map((line) => indent + "  " + line)
    .join("\n")}\n${indent}</script>\n`;
}

function head({
  description,
  imageAlt,
  imagePath,
  jsonLd,
  musicMeta = "",
  ogType,
  preloadImage,
  title,
  titleTag,
  url
}) {
  const image = imageInfo(imagePath);
  const imageUrl = absoluteUrl(image.path);
  const en = new URL(url).pathname.startsWith("/en/");

  return `<!doctype html>
<html lang="${en ? "en" : "zh-Hans"}" prefix="og: https://ogp.me/ns# music: https://ogp.me/ns/music#">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="mrc-root" content="/">
    <title>${escapeHtml(titleTag)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
    <link rel="canonical" href="${escapeHtml(url)}">
    ${alternateLinks(url)}
    <link rel="alternate" type="application/ld+json" href="${absoluteUrl("artist.json")}" title="Artist and music catalog">
    <link rel="alternate" type="text/plain" href="${absoluteUrl("llms.txt")}" title="Site reference index">
    <link rel="icon" type="image/png" sizes="48x48" href="assets/favicon-48-2026.png">
    <link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon-2026.png">
${meta("og:title", title)}${meta("og:type", ogType)}${meta("og:url", url)}${meta("og:site_name", site.artistName)}${meta("og:locale", en ? "en_US" : "zh_CN")}${meta("og:description", description)}${meta("og:image", imageUrl)}${meta("og:image:secure_url", imageUrl)}${meta("og:image:type", image.mime)}${meta("og:image:width", String(image.width))}${meta("og:image:height", String(image.height))}${meta("og:image:alt", imageAlt)}${musicMeta}${nameMeta("twitter:card", "summary_large_image")}${nameMeta("twitter:title", title)}${nameMeta("twitter:description", description)}${nameMeta("twitter:image", imageUrl)}${nameMeta("twitter:image:alt", imageAlt)}${preloadImage || ""}${jsonLd ? jsonLdScript(jsonLd) : ""}    <link rel="stylesheet" href="styles.css?v=${assetVersion}">
    <script src="app.js?v=${assetVersion}" defer></script>
  </head>
`;
}

function releaseMusicMeta(track) {
  let output = meta("music:musician", homeUrl);
  output += meta("music:release_date", track.released);
  trackNamesFor(track).forEach((_, index) => {
    output += meta("music:song", absoluteUrl(singlePath(track, index)));
    output += meta("music:song:track", String(index + 1));
  });
  return output;
}

function singleMusicMeta(track, index) {
  let output = meta("music:musician", homeUrl);
  output += meta("music:album", absoluteUrl(releasePath(track)));
  output += meta("music:album:track", String(index + 1));
  if (track.trackCount === 1) {
    output += meta("music:duration", parseLengthSeconds(track.length));
  }
  const youtubeId = youtubeIdFor(track, index);
  if (youtubeId) {
    const videoUrl = youtubeEmbedUrl(youtubeId);
    output += meta("og:video", videoUrl);
    output += meta("og:video:secure_url", videoUrl);
    output += meta("og:video:type", "text/html");
    output += meta("og:video:width", "1280");
    output += meta("og:video:height", "720");
  }
  return output;
}

function artistReference() {
  return {
    "@id": artistId
  };
}

function identityLinks(links) {
  return links.map((item) => item.url).filter((url) => !/[/#]search(?:[/?]|$)/.test(url));
}

function artistEntity() {
  return {
    "@type": "MusicGroup",
    "@id": artistId,
    name: "medium rare code",
    alternateName: ["半熟代码", site.artistName],
    url: homeUrl,
    image: absoluteUrl(ogImagePath("home")),
    logo: absoluteUrl("assets/medium-rare-code-logo-2026.png"),
    genre: [...new Set(site.tracks.map((track) => track.genre).filter(Boolean))],
    sameAs: identityLinks(site.artistLinks)
  };
}

function breadcrumb(items) {
  return {
    "@type": "BreadcrumbList",
    "@id": absoluteUrl(items.at(-1).path) + "#breadcrumb",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path)
    }))
  };
}

function websiteEntity() {
  return {
    "@type": "WebSite",
    "@id": homeUrl + "#website",
    url: homeUrl,
    name: "medium rare code",
    alternateName: ["半熟代码", site.artistName],
    inLanguage: ["zh-Hans", "en"],
    publisher: artistReference()
  };
}

function webPageEntity({ url, name, description, entity, type = "WebPage", hasBreadcrumb = true }) {
  return {
    "@type": type,
    "@id": url + "#webpage",
    url,
    name,
    description,
    inLanguage: new URL(url).pathname.startsWith("/en/") ? "en" : "zh-Hans",
    isPartOf: { "@id": homeUrl + "#website" },
    about: artistReference(),
    mainEntity: { "@id": entity },
    ...(hasBreadcrumb ? { breadcrumb: { "@id": url + "#breadcrumb" } } : {})
  };
}

function musicRecordingEntity(track, index) {
  const url = absoluteUrl(singlePath(track, index));
  const duration = track.trackCount === 1 ? parseLengthSeconds(track.length) : "";
  return {
    "@type": "MusicRecording",
    "@id": url + "#recording",
    name: trackNamesFor(track)[index],
    ...(track.trackNamesZh && track.trackNamesZh[index]
      ? { alternateName: track.trackNamesZh[index] }
      : {}),
    url,
    description: songDescription(track, index),
    image: absoluteUrl(track.cover || site.banner),
    datePublished: track.released,
    genre: track.genre,
    ...(track.trackLanguages?.[index] ? { inLanguage: track.trackLanguages[index] } : {}),
    ...(track.trackVersions?.[index] ? { version: track.trackVersions[index] } : {}),
    ...(duration ? { duration: "PT" + duration + "S" } : {}),
    byArtist: artistReference(),
    mainEntityOfPage: { "@id": url + "#webpage" },
    inAlbum: {
      "@id": absoluteUrl(releasePath(track)) + "#release"
    }
  };
}

function releaseStructuredData(track) {
  const url = absoluteUrl(releasePath(track));
  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteEntity(),
      artistEntity(),
      webPageEntity({ url, name: releaseTitle(track), description: releaseDescription(track), entity: url + "#release" }),
      {
        "@type": "MusicAlbum",
        "@id": url + "#release",
        name: track.title,
        ...(track.titleZh ? { alternateName: track.titleZh } : {}),
        url,
        description: cleanDescription(track.description || releaseDescription(track)),
        image: absoluteUrl(track.cover || site.banner),
        datePublished: track.released,
        genre: track.genre,
        numTracks: track.trackCount,
        albumReleaseType:
          track.releaseType === "Single"
            ? "https://schema.org/SingleRelease"
            : track.releaseType === "EP"
            ? "https://schema.org/EPRelease"
            : "https://schema.org/AlbumRelease",
        byArtist: artistReference(),
        mainEntityOfPage: { "@id": url + "#webpage" },
        track: {
          "@type": "ItemList",
          numberOfItems: track.trackCount,
          itemListElement: trackNamesFor(track).map((_, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: musicRecordingEntity(track, index)
          }))
        }
      },
      breadcrumb([
        { name: track.en ? "Home" : "首页", path: track.en ? "en/" : "" },
        { name: releaseTitle(track), path: releasePath(track) }
      ])
    ]
  };
}

function singleStructuredData(track, index) {
  const url = absoluteUrl(singlePath(track, index));
  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteEntity(),
      artistEntity(),
      webPageEntity({ url, name: songTitle(track, index), description: songDescription(track, index), entity: url + "#recording" }),
      {
        "@type": "MusicAlbum",
        "@id": absoluteUrl(releasePath(track)) + "#release",
        name: releaseTitle(track),
        url: absoluteUrl(releasePath(track)),
        byArtist: artistReference()
      },
      musicRecordingEntity(track, index),
      breadcrumb([
        { name: track.en ? "Home" : "首页", path: track.en ? "en/" : "" },
        { name: releaseTitle(track), path: releasePath(track) },
        { name: songTitle(track, index), path: singlePath(track, index) }
      ])
    ]
  };
}

function homeStructuredData(en = false) {
  const url = en ? absoluteUrl("en/") : homeUrl;
  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteEntity(),
      artistEntity(),
      webPageEntity({ url, name: site.artistName, description: en ? bio : "medium rare code（半熟代码）独立音乐人官方网站：原创单曲、专辑介绍及全平台收听链接。", entity: url + "#releases", type: "CollectionPage", hasBreadcrumb: false }),
      {
        "@type": "ItemList",
        "@id": url + "#releases",
        name: en ? "Singles and albums" : "原创单曲与专辑",
        numberOfItems: site.tracks.length,
        itemListElement: (en ? enTracks : site.tracks).map((track, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: releaseTitle(track),
          url: absoluteUrl(releasePath(track))
        }))
      }
    ]
  };
}

function platformSlug(label) {
  const slugs = {
    "Apple Music": "apple-music",
    "YouTube Music": "youtube-music",
    Spotify: "spotify",
    "QQ 音乐": "qq-music",
    网易云: "netease-cloud-music"
  };
  return slugs[label] || String(label).toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function platformIcon(label) {
  const icons = {
    "Apple Music": "assets/logos/apple-music.svg",
    "YouTube Music": "assets/logos/youtube-music.svg",
    Spotify: "assets/logos/spotify.svg",
    "QQ 音乐": "assets/logos/qq-music.svg",
    网易云: "assets/logos/netease-cloud-music.svg"
  };
  return icons[label] || "";
}

function searchUrl(base, title) {
  return base + encodeURIComponent((site.platformSearchName || site.artistName) + " " + title);
}

function songPlatformLinks(track, index) {
  if (track.songLinks?.[index]) {
    return track.songLinks[index];
  }
  if (track.trackCount === 1 || (track.links && track.links.length === 1)) {
    return track.links;
  }
  const title = trackNamesFor(track)[index];
  const neteaseTitle = (track.trackNamesZh && track.trackNamesZh[index]) || title;
  return [
    {
      label: "Apple Music",
      url: track.appleSongUrls?.[index] || searchUrl("https://music.apple.com/us/search?term=", title),
      primary: true
    },
    {
      label: "YouTube Music",
      url: searchUrl("https://music.youtube.com/search?q=", title)
    },
    {
      label: "Spotify",
      url: track.spotifySongUrls?.[index] || searchUrl("https://open.spotify.com/search/", title)
    },
    {
      label: "QQ 音乐",
      url:
        (track.qqSongUrls && track.qqSongUrls[index]) ||
        searchUrl("https://y.qq.com/n/ryqq/search?w=", title) + "&t=song"
    },
    {
      label: "网易云",
      url: searchUrl("https://music.163.com/#/search/m/?s=", neteaseTitle)
    }
  ];
}

function analyticsAttributes(context, label) {
  const values = {
    "data-analytics-event": "platform_clickthrough",
    "data-platform": platformSlug(label),
    "data-link-scope": context.scope,
    "data-release-slug": context.releaseSlug,
    "data-release-title": context.releaseTitle,
    "data-song-slug": context.songSlug,
    "data-song-title": context.songTitle
  };
  return Object.entries(values)
    .filter(([, value]) => value)
    .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
    .join("");
}

function platformLinksHtml(links, context) {
  return links
    .map((item) => {
      const slug = platformSlug(item.label);
      const icon = platformIcon(item.label);
      const iconHtml = icon
        ? `<span class="platform-logo platform-logo-${slug}"><img src="${escapeHtml(
            icon
          )}" alt="" width="22" height="22" loading="lazy" decoding="async"></span>`
        : "";
      return `<a class="platform-link" href="${escapeHtml(
        item.url
      )}" target="_blank" rel="noopener noreferrer"${analyticsAttributes(
        context,
        item.label
      )}><span class="platform-name">${iconHtml}<span class="platform-label">${escapeHtml(
        context.en ? ({ "QQ 音乐": "QQ Music", "网易云": "NetEase Cloud Music" }[item.label] || item.label) : item.label
      )}</span></span></a>`;
    })
    .join("\n");
}

function coverImageHtml(track, className, options = {}) {
  const sizes = options.sizes || "100vw";
  const loading = options.loading || "lazy";
  const priority = options.fetchPriority
    ? ` fetchpriority="${escapeHtml(options.fetchPriority)}"`
    : "";
  return `<img class="${escapeHtml(className)}" src="${escapeHtml(
    track.cover || site.banner
  )}" srcset="${escapeHtml(optimizedCoverPath(track, 160))} 160w, ${escapeHtml(
    optimizedCoverPath(track, 480)
  )} 480w, ${escapeHtml(
    optimizedCoverPath(track, 800)
  )} 800w" sizes="${escapeHtml(sizes)}" width="800" height="800" alt="${escapeHtml(
    options.alt === undefined ? releaseTitle(track) + (track.en ? " cover" : " 封面") : options.alt
  )}" loading="${escapeHtml(loading)}" decoding="async"${priority}>`;
}

function trackMeta(track) {
  return [
    track.en ? track.releaseType : releaseTypeLabel(track.releaseType),
    track.en ? track.released : formatDate(track.released),
    track.genre,
    recordingLanguage(track),
    track.length
  ]
    .filter(Boolean)
    .join(" / ");
}

function songMeta(track, index) {
  return [
    track.en ? "Track" : "单曲",
    track.en ? track.released : formatDate(track.released),
    track.genre,
    recordingLanguage(track, index),
    track.trackCount === 1 ? track.length : ""
  ]
    .filter(Boolean)
    .join(" / ");
}

function tagsHtml(tags) {
  return `<div class="tag-list">${tags
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join("")}</div>`;
}

function chapterFor(track) {
  const chapters = site.chapters || [];
  if (track.en) {
    const chapter = chapters.find(item => item.id === track.chapter);
    return { ...chapter, title: chapter.titleEn };
  }
  return (
    chapters.find((item) => item.id === track.chapter) || {
      id: track.chapter || "rain",
      num: "01",
      title: "生活切片",
      titleEn: "Life Slice"
    }
  );
}

function miniPlatformLinksHtml(links, context) {
  return links
    .map((item) => {
      const slug = platformSlug(item.label);
      const icon = platformIcon(item.label);
      const iconHtml = icon
        ? `<img src="${escapeHtml(icon)}" alt="" width="15" height="15" loading="lazy" decoding="async">`
        : "";
      return `<a class="mini-platform-btn mini-platform-${slug}" href="${escapeHtml(
        item.url
      )}" target="_blank" rel="noopener noreferrer" title="在 ${escapeHtml(
        item.label
      )} 收听" aria-label="在 ${escapeHtml(item.label)} 收听 ${escapeHtml(
        context.releaseTitle || context.songTitle || ""
      )}"${analyticsAttributes(
        context,
        item.label
      )}>${iconHtml}<span class="platform-label sr-only">${escapeHtml(item.label)}</span></a>`;
    })
    .join("");
}

function cardTrackDrawerHtml(track) {
  if (track.trackCount <= 1) {
    return "";
  }
  const items = trackNamesFor(track)
    .map((_, index) => {
      return `<a class="card-track-pill" href="${escapeHtml(singlePath(track, index))}">
        <span class="card-track-idx">${String(index + 1).padStart(2, "0")}</span>
        <span class="card-track-name">${escapeHtml(songTitle(track, index))} ${languageTag(track, index)}</span>
      </a>`;
    })
    .join("");
  return `<div class="card-track-drawer" aria-label="收录曲目">
    <div class="card-track-drawer-header">
      <span>收录曲目 · 共 ${track.trackCount} 首</span>
    </div>
    <div class="card-track-pills">${items}</div>
  </div>`;
}

function releaseCardHtml(track, options = {}) {
  const compact = Boolean(options.compact);
  const { catNo } = track;
  const chapter = chapterFor(track);
  const fullTitle = releaseTitle(track);
  const desc = cleanDescription(track.description || releaseDescription(track));
  const searchCorpus = [
    catNo,
    track.title,
    track.titleZh || "",
    track.genre,
    track.releaseType,
    chapter.title,
    chapter.titleEn,
    desc,
    ...trackNamesFor(track),
    ...(track.trackNamesZh || [])
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const turntablePayload = compact
    ? ""
    : ` data-chapter="${escapeHtml(chapter.id)}" data-genre="${escapeHtml(
        track.genre
      )}" data-type="${escapeHtml(track.releaseType)}" data-slug="${escapeHtml(
        track.slug
      )}" data-catalog="${escapeHtml(catNo)}" data-chapter-title="${escapeHtml(
        chapter.num + " · " + chapter.title
      )}" data-title-en="${escapeHtml(track.title)}" data-title-zh="${escapeHtml(
        track.titleZh || ""
      )}" data-meta="${escapeHtml(trackMeta(track))}" data-cover="${escapeHtml(
        optimizedCoverPath(track, 800)
      )}" data-url="${escapeHtml(releasePath(track))}" data-search="${escapeHtml(searchCorpus)}"`;

  const drawer = compact ? "" : cardTrackDrawerHtml(track);
  const details = compact
    ? ""
    : `<p class="release-description">${escapeHtml(desc)}</p>
${drawer ? `  ${drawer}\n` : ""}  ${tagsHtml(track.tags)}`;

  const turntableBtn = compact
    ? ""
    : `<button class="turntable-load-btn" type="button" data-turntable-select="${escapeHtml(
        track.slug
      )}" title="置入黑胶唱机展台预览">
        <span class="turntable-dot" aria-hidden="true"></span>
        <span>置入唱机</span>
      </button>`;

  const miniPlatforms = compact
    ? ""
    : `<div class="card-platform-strip" aria-label="流媒体直达">${miniPlatformLinksHtml(track.links, {
        scope: "release",
        releaseSlug: track.slug,
        releaseTitle: fullTitle
      })}</div>`;

  return `<article class="release-card${compact ? " compact-card" : ""}${
    track.trackCount > 1 && !compact ? " is-multitrack" : ""
  }${track.releaseType === "Album" && !compact ? " is-flagship-album" : ""}"${turntablePayload}>
<div class="card-archival-top">
  <span class="catalog-stamp">${escapeHtml(catNo)}</span>
  <span class="chapter-stamp">${escapeHtml(chapter.num)} / ${escapeHtml(chapter.title)}</span>
  <span class="duration-stamp">${escapeHtml(track.en ? track.releaseType : releaseTypeLabel(track.releaseType))} · ${escapeHtml(
    track.length || ""
  )}</span>
</div>
<div class="release-sleeve-stage">
  <div class="release-art-frame">
  ${coverImageHtml(track, "release-art", {
    sizes: compact
      ? "(max-width: 720px) calc(100vw - 40px), 340px"
      : "(max-width: 720px) calc(100vw - 40px), (max-width: 980px) calc(50vw - 50px), 380px"
  })}
  </div>
  <div class="vinyl-disc-peek" aria-hidden="true">
    <div class="vinyl-disc-grooves">
      <div class="vinyl-disc-label"><span>${escapeHtml(catNo)}</span></div>
    </div>
  </div>
</div>
<div class="release-card-body">
  <p class="release-type">${escapeHtml(track.en ? track.releaseType : releaseTypeLabel(track.releaseType))} · ${escapeHtml(
    track.genre
  )} · ${escapeHtml(track.en ? track.released : formatDate(track.released))}</p>
  <h3><a href="${escapeHtml(releasePath(track))}"><span class="card-title-en">${escapeHtml(
    track.title
  )}</span>${
    track.titleZh ? `<span class="card-title-zh">${escapeHtml(track.titleZh)}</span>` : ""
  }</a></h3>
  <p class="release-meta">${escapeHtml(trackMeta(track))}</p>
${details ? `  ${details}\n` : ""}  <div class="card-actions">
${miniPlatforms ? `    ${miniPlatforms}\n` : ""}    <div class="card-action-buttons">
${turntableBtn ? `      ${turntableBtn}\n` : ""}      <a class="button button-small" href="${escapeHtml(
        releasePath(track)
      )}" aria-label="${track.en ? "Explore " + escapeHtml(fullTitle) : "查看 " + escapeHtml(fullTitle) + " 的作品介绍与收听链接"}">${track.en ? "Details" : "作品详情"}</a>
    </div>
  </div>
</div>
</article>`;
}

function trackListHtml(track) {
  return trackNamesFor(track)
    .map((_, index) => {
      const current = track.trackCount === 1;
      const hasMv = Boolean(youtubeIdFor(track, index));
      return `<a class="track-list-item" href="${escapeHtml(
        singlePath(track, index)
      )}">
  <span class="track-number">${String(index + 1).padStart(2, "0")}</span>
  <span class="track-title">${escapeHtml(songTitle(track, index))} ${languageTag(track, index)}${
    hasMv ? `<span class="mv-pill">MV</span>` : ""
  }</span>
  <span class="track-action">${current ? (track.en ? "Current" : "当前作品") : "→"}</span>
</a>`;
    })
    .join("\n");
}

function singleCardHtml(track, index) {
  return `<article class="single-card">
  <a class="single-card-link" href="${escapeHtml(singlePath(track, index))}">
    ${coverImageHtml(track, "single-card-art", { alt: "", sizes: "74px" })}
    <span class="single-card-copy">
      <span class="single-card-title">${escapeHtml(songTitle(track, index))}</span>
      <span class="single-card-release">${escapeHtml(releaseTitle(track))} · ${recordingLanguage(track,index)}</span>
    </span>
  </a>
</article>`;
}

function siteHeaderHtml(pagePath) {
  const en = pagePath.startsWith("en/");
  const home = en ? "/en/" : "/";
  const alternate = en ? "/" + pagePath.slice(3) : "/en/" + pagePath;
  const nav = en ? "Main navigation" : "主导航";
  return `<header class="site-header" aria-label="${nav}">
  <a class="brand-mark" href="${home}" aria-label="${escapeHtml(site.artistName)} ${en ? "home" : "首页"}">
    <span class="brand-logo-badge" aria-hidden="true">
      <img class="brand-icon" src="assets/optimized/brand-80.webp" width="38" height="38" alt="" aria-hidden="true">
    </span>
    <span class="brand-text-stack">
      <span class="brand-name-en">medium rare code / 半熟代码</span>
      <span class="brand-name-zh">Raw input, warm output.</span>
    </span>
  </a>
  <nav class="nav-links" aria-label="${nav}">
    <a href="${home}#crate">◎ ${en ? "Record crate" : "黑胶唱片箱"}</a>
    <a href="${home}#catalog">${en ? "Search" : "曲目检索"}</a>
    <a href="${home}#bio">${en ? "About" : "关于"}</a>
    <a class="language-switch" href="${alternate}" hreflang="${en ? "zh-Hans" : "en"}" lang="${en ? "zh-Hans" : "en"}" aria-label="${en ? "中文 · 切换到中文" : "EN · Switch to English"}">${en ? "中文" : "EN"}</a>
  </nav>
</header>`;
}

function siteFooterHtml() {
  return `<footer class="site-footer">
  <div class="footer-col-brand">
    <p class="footer-title">${escapeHtml(site.artistName)}</p>
    <p class="footer-sub">Raw input, warm output. ${site.tracks.length} Releases · ${recordingCount} Original Recordings · Pacific Northwest.</p>
  </div>
  <div class="footer-col-meta">
    <span class="footer-coord">Seattle, PNW · Independent Sound Archive</span>
    <span class="footer-copyright">© <span id="footer-year">${new Date().getFullYear()}</span> medium rare code</span>
  </div>
</footer>`;
}

function shareButtonHtml(en) {
  return `<button class="button button-ghost share-button" id="copy-share-link" type="button">
  <svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M15 7h-4.5A6.5 6.5 0 0 0 4 13.5V16"></path>
    <path d="M14 3l5 4-5 4"></path>
  </svg>
  <span class="share-label">${en ? "Copy link" : "分享链接"}</span>
</button>`;
}

function breadcrumbHtml(items) {
  return `<nav class="breadcrumbs" aria-label="${items[0].path ? "Breadcrumb" : "面包屑导航"}"><ol>${items.map((item, index) =>
    `<li>${index === items.length - 1
      ? `<span aria-current="page">${escapeHtml(item.name)}</span>`
      : `<a href="${escapeHtml(item.path || "./")}">${escapeHtml(item.name)}</a>`}</li>`
  ).join("")}</ol></nav>`;
}

function relatedReleases(track) {
  const tracks = track.en ? enTracks : site.tracks;
  const position = tracks.indexOf(track);
  return tracks.filter((item) => item.slug !== track.slug).sort((a, b) => {
    const chapterMatch = Number(b.chapter === track.chapter) - Number(a.chapter === track.chapter);
    const genreMatch = Number(b.genre === track.genre) - Number(a.genre === track.genre);
    return chapterMatch || genreMatch || Math.abs(tracks.indexOf(a) - position) - Math.abs(tracks.indexOf(b) - position);
  });
}

function releaseBody(track) {
  const title = releaseTitle(track);
  const { catNo } = track;
  const chapter = chapterFor(track);
  const related = relatedReleases(track)
    .slice(0, 3)
    .map((item) => releaseCardHtml(item, { compact: true }))
    .join("\n");
  return `<body data-page="song" data-prerendered="true" data-track="${escapeHtml(track.slug)}">
${siteHeaderHtml(releasePath(track))}
<main class="song-page" style="--ambient-cover: url('/${escapeHtml(optimizedCoverPath(track, 480))}')">
  <div class="ambient-backdrop" aria-hidden="true"></div>
  ${breadcrumbHtml([{ name: track.en ? "Home" : "首页", path: track.en ? "en/" : "" }, { name: title, path: releasePath(track) }])}
  <section class="song-hero" aria-labelledby="song-title">
    <div class="vinyl-monograph-stage">
      <div class="monograph-frame-bar">
        <span>${escapeHtml(catNo)}</span>
        <span>${escapeHtml(chapter.num)} · ${escapeHtml(chapter.title)}</span>
        <span>33⅓ RPM</span>
      </div>
      <div class="monograph-sleeve-wrap">
        ${coverImageHtml(track, "song-art", {
          alt: title + (track.en ? " cover" : " 封面"),
          loading: "eager",
          fetchPriority: "high",
          sizes: "(max-width: 980px) calc(100vw - 40px), 440px"
        })}
        <div class="monograph-vinyl-disc" aria-hidden="true">
          <div class="monograph-vinyl-grooves">
            <div class="monograph-vinyl-center" style="background-image: url('/${escapeHtml(optimizedCoverPath(track, 160))}')"></div>
          </div>
        </div>
      </div>
      <div class="monograph-caption-bar">
        <span>${escapeHtml(track.released)}</span>
        <span>${escapeHtml(track.genre)}</span>
        <span>${escapeHtml(track.length || "—")}</span>
      </div>
    </div>
    <div class="song-copy">
      <p class="eyebrow" id="song-type">${escapeHtml(track.en ? track.releaseType : releaseTypeLabel(track.releaseType))} · ${escapeHtml(
        catNo
      )} · ${escapeHtml(chapter.title)}</p>
      <h1 id="song-title">${escapeHtml(title).replace(/ (\([^()]+\))$/, ' <span class="release-edition">$1</span>')}</h1>
      <div class="song-meta-row">
        <p class="song-meta" id="song-meta">${escapeHtml(trackMeta(track))}</p>
        ${shareButtonHtml(track.en)}
      </div>
      <div class="context-actions">
        <a class="single-release-link" href="${track.en ? "/en/" : "/"}#crate:${escapeHtml(track.slug)}">◎ ${track.en ? "View in record crate" : "在黑胶唱片箱中定位"} →</a>
      </div>
      <div class="liner-notes-box">
        <span class="liner-notes-kicker">${track.en ? "Liner notes" : "创作手记"}</span>
        <p class="song-description" id="song-description">${escapeHtml(
          track.description || releaseDescription(track)
        )}</p>
      </div>
      <div class="release-track-panel">
        <div class="track-panel-heading">${track.en ? "Track list" : "收录曲目"} (${track.trackCount})</div>
        <div class="track-list" id="track-list" aria-label="${track.en ? "Track list" : "曲目列表"}">${trackListHtml(track)}</div>
      </div>
    </div>
  </section>
  <section class="section song-links-section" aria-labelledby="platform-title">
    <div class="section-heading">
      <p class="eyebrow">${track.en ? "Listen" : "全平台收听"}</p>
      <h2 id="platform-title">${track.en ? "Choose a streaming service" : "在你常用的音乐平台打开这张作品。"}</h2>
    </div>
    <div class="platform-grid" id="song-links">${platformLinksHtml(track.links, {
      en: track.en,
      scope: "release",
      releaseSlug: track.slug,
      releaseTitle: title
    })}</div>
  </section>
  <section class="section more-releases" aria-labelledby="more-title">
    <div class="section-heading">
      <p class="eyebrow">${track.en ? "Related releases" : "同频作品推荐"}</p>
      <h2 id="more-title">${track.en ? "More from medium rare code" : "继续探索更多 " + escapeHtml(site.artistName) + " 作品。"}</h2>
    </div>
    <div class="release-grid compact" id="more-releases-grid">${related}</div>
  </section>
</main>
${siteFooterHtml()}
</body>`;
}

function singleBody(track, index) {
  const title = songTitle(track, index);
  const { catNo } = track;
  const chapter = chapterFor(track);
  const youtubeId = youtubeIdFor(track, index);
  const related = relatedReleases(track)
    .flatMap((item) => trackNamesFor(item).map((_, itemIndex) => ({ track: item, index: itemIndex })))
    .slice(0, 4)
    .map((item) => singleCardHtml(item.track, item.index))
    .join("\n");
  const video = youtubeId
    ? `<section class="section video-section" id="music-video-section" aria-labelledby="music-video-title">
    <div class="section-heading">
      <p class="eyebrow">${track.en ? "Music video" : "官方 MV"}</p>
      <h2 id="music-video-title">Official Music Video</h2>
    </div>
    <div class="video-frame" id="music-video-frame">
      <iframe src="${escapeHtml(
        youtubeEmbedUrl(youtubeId)
      )}?rel=0" title="${escapeHtml(
        title
      )} MV" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
    </div>
  </section>`
    : `<section class="section video-section" id="music-video-section" aria-labelledby="music-video-title" hidden>
    <div class="section-heading"><p class="eyebrow">${track.en ? "Music video" : "官方 MV"}</p><h2 id="music-video-title">${track.en ? "Official music video" : "官方音乐视频。"}</h2></div>
    <div class="video-frame" id="music-video-frame"></div>
  </section>`;
  return `<body data-page="single" data-prerendered="true" data-release="${escapeHtml(
    track.slug
  )}" data-song="${escapeHtml(songSlug(track, index))}">
${siteHeaderHtml(singlePath(track, index))}
<main class="song-page single-page" style="--ambient-cover: url('/${escapeHtml(optimizedCoverPath(track, 480))}')">
  <div class="ambient-backdrop" aria-hidden="true"></div>
  ${breadcrumbHtml([{ name: track.en ? "Home" : "首页", path: track.en ? "en/" : "" }, { name: releaseTitle(track), path: releasePath(track) }, { name: title, path: singlePath(track, index) }])}
  <section class="song-hero" aria-labelledby="song-title">
    <div class="vinyl-monograph-stage">
      <div class="monograph-frame-bar">
        <span>${escapeHtml(catNo)}</span>
        <span>TRACK ${String(index + 1).padStart(2, "0")} / ${String(track.trackCount).padStart(2, "0")}</span>
        <span>45 RPM</span>
      </div>
      <div class="monograph-sleeve-wrap">
        ${coverImageHtml(track, "song-art", {
          alt: title + (track.en ? " cover" : " 封面"),
          loading: "eager",
          fetchPriority: "high",
          sizes: "(max-width: 980px) calc(100vw - 40px), 440px"
        })}
        <div class="monograph-vinyl-disc" aria-hidden="true">
          <div class="monograph-vinyl-grooves">
            <div class="monograph-vinyl-center" style="background-image: url('/${escapeHtml(optimizedCoverPath(track, 160))}')"></div>
          </div>
        </div>
      </div>
      <div class="monograph-caption-bar">
        <span>${escapeHtml(track.released)}</span>
        <span>${escapeHtml(track.genre)}</span>
        <span>${escapeHtml(chapter.num)} · ${escapeHtml(chapter.title)}</span>
      </div>
    </div>
    <div class="song-copy">
      <p class="eyebrow" id="song-type">${track.en ? "Recording" : "单曲录音"} · TRACK ${String(index + 1).padStart(2, "0")} · ${escapeHtml(
        catNo
      )}</p>
      <h1 id="song-title">${escapeHtml(title)}</h1>
      <div class="song-meta-row">
        <p class="song-meta" id="song-meta">${escapeHtml(songMeta(track, index))}</p>
        ${shareButtonHtml(track.en)}
      </div>
      <div class="context-actions">
        <a class="single-release-link" id="single-release-link" href="${escapeHtml(
          releasePath(track)
        )}">${track.en ? "From " + escapeHtml(track.title) : "收录于《" + escapeHtml(releaseTitle(track)) + "》"} →</a>
        <a class="single-release-link" href="${track.en ? "/en/" : "/"}#crate:${escapeHtml(track.slug)}/${escapeHtml(songSlug(track, index))}">◎ ${track.en ? "View in record crate" : "在黑胶唱片箱中打开"} →</a>
      </div>
      <div class="liner-notes-box">
        <span class="liner-notes-kicker">${track.en ? "About this track" : "单曲背景"}</span>
        <p class="song-description" id="song-description">${escapeHtml(
          track.trackDescriptions?.[index] || songDescription(track, index)
        )}</p>
      </div>
    </div>
  </section>
  <section class="section song-links-section" aria-labelledby="platform-title">
    <div class="section-heading">
      <p class="eyebrow">${track.en ? "Listen" : "全平台收听"}</p>
      <h2 id="platform-title">${track.en ? "Choose a streaming service" : "选择平台播放这首歌。"}</h2>
    </div>
    <div class="platform-grid" id="song-links">${platformLinksHtml(
      songPlatformLinks(track, index),
      {
        en: track.en,
        scope: "song",
        releaseSlug: track.slug,
        releaseTitle: releaseTitle(track),
        songSlug: songSlug(track, index),
        songTitle: title
      }
    )}</div>
  </section>
  ${video}
  <section class="section" aria-labelledby="album-tracks-title">
    <div class="section-heading"><p class="eyebrow">${track.en ? "Track list" : "所属专辑"}</p><h2 id="album-tracks-title">${track.en ? "All tracks on " + escapeHtml(track.title) : "《" + escapeHtml(releaseTitle(track)) + "》全部曲目。"}</h2></div>
    <div class="track-list">${trackListHtml(track)}</div>
  </section>
  <section class="section more-releases" aria-labelledby="more-title">
    <div class="section-heading"><p class="eyebrow">${track.en ? "Related tracks" : "更多单曲推荐"}</p><h2 id="more-title">${track.en ? "Keep listening" : "继续探索更多单曲。"}</h2></div>
    <div class="single-grid" id="more-releases-grid">${related}</div>
  </section>
</main>
${siteFooterHtml()}
</body>`;
}

function masterTrackIndexHtml() {
  let counter = 0;
  const rows = [];
  site.tracks.forEach((track) => {
    const { catNo } = track;
    const chapter = chapterFor(track);
    trackNamesFor(track).forEach((rawName, index) => {
      counter += 1;
      const numStr = String(counter).padStart(2, "0");
      const fullSongTitle = songTitle(track, index);
      const url = singlePath(track, index);
      const hasMv = Boolean(youtubeIdFor(track, index));
      const searchStr = [
        numStr,
        catNo,
        fullSongTitle,
        releaseTitle(track),
        track.genre,
        chapter.title,
        chapter.titleEn,
        track.released
      ]
        .join(" ")
        .toLowerCase();

      rows.push(`<a class="master-track-row" href="${escapeHtml(
        url
      )}" data-chapter="${escapeHtml(chapter.id)}" data-genre="${escapeHtml(
        track.genre
      )}" data-track-search="${escapeHtml(searchStr)}">
  <span class="mtr-index">${numStr}</span>
  <span class="mtr-main">
    <span class="mtr-song-title">${escapeHtml(fullSongTitle)} ${languageTag(track, index)}${
        hasMv ? `<span class="mv-pill">MV</span>` : ""
      }</span>
    <span class="mtr-release-sub">${escapeHtml(catNo)} · 收录于《${escapeHtml(
        releaseTitle(track)
      )}》</span>
  </span>
  <span class="mtr-chapter"><span class="mtr-chapter-dot mtr-dot-${escapeHtml(
    chapter.id
  )}"></span>${escapeHtml(chapter.num)} · ${escapeHtml(chapter.title)}</span>
  <span class="mtr-genre">${escapeHtml(track.genre)}</span>
  <span class="mtr-date">${escapeHtml(track.released)}</span>
  <span class="mtr-arrow" aria-hidden="true">↗</span>
</a>`);
    });
  });
  return rows.join("\n");
}

function preloadCover(track) {
  return `    <link rel="preload" as="image" href="${escapeHtml(
    track.cover || site.banner
  )}" imagesrcset="${escapeHtml(optimizedCoverPath(track, 160))} 160w, ${escapeHtml(optimizedCoverPath(track, 480))} 480w, ${escapeHtml(
    optimizedCoverPath(track, 800)
  )} 800w" imagesizes="(max-width: 980px) calc(100vw - 40px), 420px" fetchpriority="high">\n`;
}

function writePage(relativePath, html) {
  if (relativePath.endsWith(".txt")) {
    html = html.replace(/[ \t]+$/gm, "");
  }
  if (relativePath.endsWith(".html")) {
    // Some crawlers ignore <base>. Every HTML URL must resolve correctly on its own.
    const rooted = (url) => /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(url)
      ? url
      : "/" + url.replace(/^\.\//, "");
    html = html.replace(/\b(href|src|srcset|imagesrcset)="([^"]+)"/g, (_, attribute, value) => {
      const resolved = attribute.endsWith("srcset")
        ? value.split(",").map((candidate) => {
            const [url, ...descriptor] = candidate.trim().split(/\s+/);
            return [rooted(url), ...descriptor].join(" ");
          }).join(", ")
        : rooted(value);
      return `${attribute}="${resolved}"`;
    });
  }
  const target = path.join(rootDir, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
}

function replaceGeneratedBlock(html, name, content) {
  const pattern = new RegExp(
    `(<!-- mrc:${name}:start -->)[\\s\\S]*?(<!-- mrc:${name}:end -->)`
  );
  if (!pattern.test(html)) {
    throw new Error(`Could not find generated block: ${name}`);
  }
  return html.replace(pattern, (_, start, end) => `${start}\n${content}\n${end}`);
}

function sotaCatalogScriptHtml() {
  let globalCounter = 0;
  const releases = site.tracks.map((track, rIdx) => {
    const { catNo } = track;
    const chapter = chapterFor(track);
    const songs = trackNamesFor(track).map((rawName, sIdx) => {
      globalCounter += 1;
      const ytId = youtubeIdFor(track, sIdx) || "";
      return {
        index: sIdx,
        language: track.trackLanguages?.[sIdx] || "und",
        titleEn: songTitle(enTracks[rIdx], sIdx),
        descriptionEn: enTracks[rIdx].trackDescriptions[sIdx],
        numStr: String(sIdx + 1).padStart(2, "0"),
        globalNum: String(globalCounter).padStart(2, "0"),
        title: rawName,
        titleZh: (track.trackNamesZh && track.trackNamesZh[sIdx]) || "",
        fullTitle: songTitle(track, sIdx),
        slug: songSlug(track, sIdx),
        url: singlePath(track, sIdx),
        youtubeId: ytId,
        // Only show artist-provided notes in the crate, not SEO summaries.
        description: track.trackDescriptions?.[sIdx] || "",
        links: songPlatformLinks(track, sIdx).map((l) => ({
          label: l.label,
          slug: platformSlug(l.label),
          url: l.url
        }))
      };
    });
    return {
      index: rIdx,
      descriptionEn: enTracks[rIdx].description,
      slug: track.slug,
      catNo,
      title: track.title,
      titleZh: track.titleZh || "",
      fullTitle: releaseTitle(track),
      releaseType: track.releaseType,
      typeLabel: releaseTypeLabel(track.releaseType),
      released: track.released,
      dateLabel: formatDate(track.released),
      genre: track.genre,
      length: track.length || "",
      trackCount: track.trackCount || songs.length,
      chapterId: chapter.id,
      chapterNum: chapter.num,
      chapterTitle: chapter.title,
      chapterTitleEn: chapter.titleEn,
      cover: track.cover || site.banner,
      cover160: "/" + optimizedCoverPath(track, 160),
      cover480: "/" + optimizedCoverPath(track, 480),
      cover800: "/" + optimizedCoverPath(track, 800),
      url: releasePath(track),
      description: track.description || "",
      tags: track.tags || [],
      links: (track.links || []).map((l) => ({
        label: l.label,
        slug: platformSlug(l.label),
        url: l.url
      })),
      songs
    };
  });

  const payload = {
    artistName: site.artistName,
    tagline: site.tagline,
    languages,
    bioEn: bio,
    chapters: site.chapters.map(ch => ({ ...ch, quoteEn: quotes[ch.id] })),
    artistLinks: (site.artistLinks || []).map((l) => ({
      label: l.label,
      slug: platformSlug(l.label),
      url: l.url
    })),
    releases
  };

  return `<script id="mrc-sota-catalog" type="application/json">${JSON.stringify(payload).replace(/</g, "\\u003c")}</script>`;
}

function generateEnglishHome(source) {
  const crate = source.slice(source.indexOf('<div id="crate-browser"'), source.indexOf('<header class="site-header"'));
  const title = "medium rare code | Independent music from Seattle";
  const header = head({
    title, titleTag: title, url: absoluteUrl("en/"), ogType: "website",
    description: "Browse the records of medium rare code, an independent artist in Seattle. Read liner notes, explore track lists and find your favorite streaming service.",
    imageAlt: "medium rare code", imagePath: ogImagePath("home"), jsonLd: homeStructuredData(true)
  });
  // Keep every recording reachable without JavaScript, including the mixed-language releases.
  const archive = enTracks.map(track => `<article class="english-release">
    <h2><a href="${releasePath(track)}">${escapeHtml(track.title)}</a></h2>
    <p>${escapeHtml(trackMeta(track))}</p>
    ${track.description ? `<p>${escapeHtml(track.description)}</p>` : ""}
    ${track.trackCount > 1 ? `<div class="track-list">${trackListHtml(track)}</div>` : ""}
  </article>`).join("\n");
  writePage("en/index.html", header + `<body data-page="home" data-prerendered="true">
    ${crate}
    ${siteHeaderHtml("en/")}
    <main class="english-archive">
      <h1>medium rare code</h1>
      <p>${escapeHtml(bio)}</p>
      <div class="platform-grid">${platformLinksHtml(site.artistLinks, { scope: "artist", en: true })}</div>
      <div id="release-grid">${archive}</div>
    </main>
    ${siteFooterHtml()}
    ${sotaCatalogScriptHtml()}
  </body>
</html>
`.replace(/^[ \t]+$/gm, ""));
}

function generateHomePage() {
  const target = path.join(rootDir, "index.html");
  let html = fs.readFileSync(target, "utf8");
  html = html
    .replace(
      /href="\/?styles\.css(?:\?v=[^"]*)?"/,
      `href="styles.css?v=${assetVersion}"`
    )
    .replace(
      /src="\/?site-data\.js(?:\?v=[^"]*)?"/,
      `src="site-data.js?v=${assetVersion}"`
    )
    .replace(
      /src="\/?app\.js(?:\?v=[^"]*)?"/,
      `src="app.js?v=${assetVersion}"`
    );
  html = replaceGeneratedBlock(html, "home-jsonld", jsonLdScript(homeStructuredData(), "    ").trim());
  html = replaceGeneratedBlock(
    html,
    "artist-links",
    platformLinksHtml(site.artistLinks, { scope: "artist" })
  );
  html = replaceGeneratedBlock(
    html,
    "release-grid",
    site.tracks.map((track) => releaseCardHtml(track)).join("\n")
  );
  if (html.includes("<!-- mrc:track-index:start -->")) {
    html = replaceGeneratedBlock(html, "track-index", masterTrackIndexHtml());
  }
  if (html.includes("<!-- mrc:sota-data:start -->")) {
    html = replaceGeneratedBlock(html, "sota-data", sotaCatalogScriptHtml());
  }
  html = replaceGeneratedBlock(html, "alternate-languages", alternateLinks(homeUrl));
  writePage("index.html", html);
  generateEnglishHome(html);
}

// Persist content-derived dates, rather than pretending publication dates are
// modification dates or changing every date on every build.
const seoStatePath = path.join(scriptDir, "seo-state.json");
const previousSeoState = fs.existsSync(seoStatePath)
  ? JSON.parse(fs.readFileSync(seoStatePath, "utf8"))
  : {};
const nextSeoState = {};

function pageLastModified(loc) {
  const html = fs.readFileSync(path.join(rootDir, loc, "index.html"), "utf8")
    .replace(/\?v=[a-f0-9]{12}/g, "")
    .replace(/(<span id="footer-year">)[^<]*(<\/span>)/g, "$1$2");
  const hash = createHash("sha256").update(html).digest("hex");
  const key = "/" + loc;
  const previous = previousSeoState[key];
  const lastmod = previous?.hash === hash ? previous.lastmod : new Date().toISOString().slice(0, 10);
  nextSeoState[key] = { hash, lastmod };
  return lastmod;
}

function sitemapUrl({ image, loc }) {
  return `  <url>
    <loc>${escapeXml(absoluteUrl(loc))}</loc>
    <lastmod>${escapeXml(pageLastModified(loc))}</lastmod>
    <image:image>
      <image:loc>${escapeXml(absoluteUrl(image))}</image:loc>
    </image:image>
  </url>`;
}

function generateDiscoveryFiles() {
  // Reuse the public HTML's entities; the reference files add no hidden claims.
  const entities = new Map();
  const addEntity = (entity) => {
    entities.set(entity["@id"], { ...entities.get(entity["@id"]), ...entity });
    if (entity["@type"] === "MusicAlbum" && entity.track) {
      entity.track.itemListElement.forEach(({ item }) => entities.set(item["@id"], item));
    }
  };
  homeStructuredData()["@graph"].forEach(addEntity);
  site.tracks.forEach((track) => {
    releaseStructuredData(track)["@graph"].forEach(addEntity);
    if (track.trackCount > 1) {
      trackNamesFor(track).forEach((_, index) => singleStructuredData(track, index)["@graph"].forEach(addEntity));
    }
  });
  writePage("artist.json", JSON.stringify({ "@context": "https://schema.org", "@graph": [...entities.values()] }, null, 2) + "\n");

  const intro = `# Medium Rare Code / 半熟代码\n\n> Official music website for medium rare code (半熟代码). Original releases, track lists, release dates, descriptions and listening links.\n\nWebsite: ${homeUrl}\nArtist entity ID: ${artistId}\nSource: artist-maintained first-party release catalog.\n\n## Reference files\n\n- [Structured artist and complete music catalog](${absoluteUrl("artist.json")}): JSON-LD; same entity IDs and facts as the HTML pages.\n- [Full text catalog](${absoluteUrl("llms-full.txt")}): Release descriptions, recordings and listening links.\n- [Sitemap](${absoluteUrl("sitemap.xml")}): Canonical HTML pages.\n\n## Artist profiles\n\n${site.artistLinks.filter((link) => identityLinks([link]).length).map((link) => `- [${link.label}](${link.url})`).join("\n")}\n`;
  writePage("llms.txt", intro + `\n## Releases\n\n${site.tracks.map((track) => `- [${releaseTitle(track)}](${absoluteUrl(releasePath(track))}): ${track.released}; ${track.genre}; ${trackNamesFor(track).length} recording(s).`).join("\n")}\n`);
  writePage("llms-full.txt", intro + "\n## Complete discography\n\n" + site.tracks.map((track) => `### ${releaseTitle(track)}\n\nCanonical URL: ${absoluteUrl(releasePath(track))}\nRelease date: ${track.released}\nRelease type: ${track.releaseType}\nGenre: ${track.genre}\nDescription: ${cleanDescription(track.description)}\n\nRecordings:\n${trackNamesFor(track).map((_, index) => `- ${songTitle(track, index)}: ${absoluteUrl(singlePath(track, index))}${track.trackLanguages?.[index] ? `; audio language: ${track.trackLanguages[index]}` : ""}${track.trackDescriptions?.[index] ? `; ${cleanDescription(track.trackDescriptions[index])}` : ""}`).join("\n")}\n\nListening links:\n${track.links.map((link) => `- ${link.label}: ${link.url}`).join("\n")}`).join("\n\n") + "\n");

  const sitemapEntries = [
    sitemapUrl({ image: ogImagePath("home"), loc: "en/" }),
    sitemapUrl({
      image: ogImagePath("home"),
      loc: ""
    })
  ];

  [...site.tracks, ...enTracks].forEach((track) => {
    sitemapEntries.push(
      sitemapUrl({
        image: track.cover || site.banner,
        loc: releasePath(track)
      })
    );
    if (track.trackCount > 1) {
      trackNamesFor(track).forEach((_, index) => {
        sitemapEntries.push(
          sitemapUrl({
            image: track.cover || site.banner,
            loc: singlePath(track, index)
          })
        );
      });
    }
  });

  fs.writeFileSync(
    path.join(rootDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${sitemapEntries.join("\n")}
</urlset>
`
  );
  fs.writeFileSync(
    path.join(rootDir, "robots.txt"),
    `# Public artist information and releases are open to search and AI crawlers.
User-agent: *
Allow: /

# Search, user-directed retrieval and potential model training are separate uses.
User-agent: OAI-SearchBot
User-agent: GPTBot
User-agent: ChatGPT-User
User-agent: Googlebot
User-agent: Google-Extended
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: bingbot
Allow: /

Sitemap: ${absoluteUrl("sitemap.xml")}
`
  );

  const redirects = [
    "/index.html / 301",
    "/sitemap_index.xml /sitemap.xml 301",
    "/sitemap-index.xml /sitemap.xml 301"
  ];
  site.tracks.forEach((track) => {
    redirects.push(`/${releasePath(track)}index.html /${releasePath(track)} 301`);
    trackNamesFor(track).forEach((_, index) => {
      const source = standaloneSinglePath(track, index);
      if (track.trackCount === 1) {
        redirects.push(`/${source} /${releasePath(track)} 301`);
        redirects.push(`/${source}index.html /${releasePath(track)} 301`);
      } else {
        redirects.push(`/${source}index.html /${source} 301`);
      }
    });
  });
  // Keep dynamic rules after static rules. Recover only observed resource shapes.
  ["/album/:release", "/single/:release/:song"].forEach((prefix) => {
    redirects.push(`${prefix}/assets/* /assets/:splat 301`);
    ["app.js", "site-data.js", "styles.css"].forEach((file) => {
      redirects.push(`${prefix}/${file} /${file} 301`);
    });
  });
  fs.writeFileSync(path.join(rootDir, "_redirects"), redirects.join("\n") + "\n");
  fs.writeFileSync(seoStatePath, JSON.stringify(nextSeoState, null, 2) + "\n");
}

fs.rmSync(path.join(rootDir, "album"), { force: true, recursive: true });
fs.rmSync(path.join(rootDir, "single"), { force: true, recursive: true });
await generateOptimizedAssets();
generateOgImages();

[...site.tracks, ...enTracks].forEach((track) => {
  const title = releaseTitle(track);
  const description = releaseDescription(track);
  const url = absoluteUrl(releasePath(track));

  writePage(
    path.join(releasePath(track), "index.html"),
    head({
      description,
      imageAlt: title + (track.en ? " cover" : " 封面"),
      imagePath: ogImagePath(track.slug),
      jsonLd: releaseStructuredData(track),
      musicMeta: releaseMusicMeta(track),
      ogType: "music.album",
      preloadImage: preloadCover(track),
      title,
      titleTag: title + " | " + (track.en ? site.platformSearchName : site.artistName),
      url
    }) +
      releaseBody(track) +
      "\n</html>\n"
  );

  if (track.trackCount > 1) {
    trackNamesFor(track).forEach((_, index) => {
    const title = songTitle(track, index);
    const description = songDescription(track, index);
    const url = absoluteUrl(singlePath(track, index));

    writePage(
      path.join(singlePath(track, index), "index.html"),
      head({
        description,
        imageAlt: title + (track.en ? " cover" : " 封面"),
        imagePath: ogImagePath(track.slug),
        jsonLd: singleStructuredData(track, index),
        musicMeta: singleMusicMeta(track, index),
        ogType: "music.song",
        preloadImage: preloadCover(track),
        title,
        titleTag: title + (track.en ? " - Track | " + site.platformSearchName : " - 单曲 | " + site.artistName),
        url
      }) +
        singleBody(track, index) +
        "\n</html>\n"
    );
  });
  }
});

generateHomePage();
generateDiscoveryFiles();

const songPageCount = site.tracks
  .filter((track) => track.trackCount > 1)
  .reduce((total, track) => total + trackNamesFor(track).length, 0);
console.log(
  `Generated Chinese and English editions of ${site.tracks.length} release pages, ${songPageCount} canonical song pages, sitemap, redirects, and optimized images.`
);
