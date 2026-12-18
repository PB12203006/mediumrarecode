(function () {
  const site = window.MRC_SITE;
  const page = document.body.dataset.page;
  let english = document.documentElement.lang === "en";
  const tr = (zh, en) => english ? en : zh;

  function rememberLanguage(value) {
    try { localStorage.setItem("mrc-language", value); } catch { /* Storage is optional. */ }
  }

  // Generated pages already contain their final content. Only attach behavior;
  // replacing that DOM wastes work and can change what crawlers and visitors see.
  if (document.body.dataset.prerendered === "true") {
    initFooter();
    document.querySelectorAll(".site-header .language-switch").forEach(anchor => {
      anchor.addEventListener("click", () => rememberLanguage(anchor.hreflang));
    });
    document.querySelectorAll('[data-analytics-event="platform_clickthrough"]').forEach((node) => {
      node.addEventListener("click", () => {
        const data = node.dataset;
        const position = node.parentElement ? [...node.parentElement.children].indexOf(node) : 0;
        const labelNode = node.querySelector(".platform-label");
        const label = labelNode ? labelNode.textContent : data.platform || "platform";
        trackPlatformClickthrough(
          { url: node.href, label },
          {
            scope: data.linkScope,
            releaseSlug: data.releaseSlug,
            releaseTitle: data.releaseTitle,
            songSlug: data.songSlug,
            songTitle: data.songTitle
          },
          position
        );
      });
    });
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      attachCopyButton(byId("copy-share-link"), canonical.href, tr("分享链接", "Copy link"));
    }
    if (page === "home") {
      if (!initRecordCrate()) initHomeInteractions();
    }
    return;
  }

  if (!site) {
    return;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function rootHref() {
    const meta = document.querySelector('meta[name="mrc-root"]');
    return meta ? meta.getAttribute("content") || "./" : "./";
  }

  function rootUrl(path) {
    return new URL(path, new URL(rootHref(), window.location.href)).toString();
  }

  function canonicalUrl(path) {
    return new URL(path, site.baseUrl || window.location.origin).toString();
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text) {
      node.textContent = text;
    }
    return node;
  }

  function link(label, href, className) {
    const node = el("a", className || "platform-link", label);
    node.href = href;
    node.target = "_blank";
    node.rel = "noopener noreferrer";
    return node;
  }

  function compactProperties(properties) {
    return Object.fromEntries(
      Object.entries(properties).filter((entry) => {
        return entry[1] !== undefined && entry[1] !== null && entry[1] !== "";
      })
    );
  }

  function trackPlatformClickthrough(item, context, position) {
    if (!window.zaraz || typeof window.zaraz.track !== "function") {
      return;
    }

    const destination = new URL(item.url, window.location.href);
    const properties = compactProperties({
      platform: platformSlug(item.label),
      platform_name: item.label,
      link_scope: context.scope,
      page_type: page,
      release_slug: context.releaseSlug,
      release_title: context.releaseTitle,
      song_slug: context.songSlug,
      song_title: context.songTitle,
      destination_host: destination.hostname,
      platform_position: position + 1
    });

    [
      "platform_clickthrough",
      "platform_clickthrough_" + properties.platform
    ].forEach((eventName) => {
      try {
        Promise.resolve(window.zaraz.track(eventName, properties)).catch(() => {});
      } catch (_error) {
        // Analytics must never interrupt an outbound music-platform link.
      }
    });
  }

  function internalLink(label, href, className) {
    const node = el("a", className, label);
    node.href = href;
    return node;
  }

  function platformSlug(label) {
    const slugs = {
      "Apple Music": "apple-music",
      "YouTube Music": "youtube-music",
      "Spotify": "spotify",
      "QQ 音乐": "qq-music",
      "网易云": "netease-cloud-music"
    };
    return (
      slugs[label] ||
      label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    );
  }

  function platformIcon(label) {
    const icons = {
      "Apple Music": "assets/logos/apple-music.svg",
      "YouTube Music": "assets/logos/youtube-music.svg",
      "Spotify": "assets/logos/spotify.svg",
      "QQ 音乐": "assets/logos/qq-music.svg",
      "网易云": "assets/logos/netease-cloud-music.svg"
    };
    return icons[label] ? rootUrl(icons[label]) : "";
  }

  function clear(node) {
    if (node) {
      node.replaceChildren();
    }
  }

  function formatDate(value) {
    if (!value) {
      return "";
    }
    const date = new Date(value + "T00:00:00");
    return new Intl.DateTimeFormat("zh-CN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(date);
  }

  function releaseTypeLabel(type) {
    const labels = {
      Single: "单曲",
      EP: "EP",
      Album: "专辑"
    };
    return labels[type] || type;
  }

  function pairedTitle(english, chinese) {
    return chinese ? english + "（" + chinese + "）" : english;
  }

  function releaseTitle(track) {
    return pairedTitle(track.title, track.titleZh);
  }

  function trackName(track, name, index) {
    const chinese = track.trackNamesZh && track.trackNamesZh[index];
    return pairedTitle(name, chinese);
  }

  function trackNamesFor(track) {
    return track.trackNames && track.trackNames.length ? track.trackNames : [track.title];
  }

  function slugify(value) {
    const slug = value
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

  function releaseUrl(track) {
    return rootUrl("album/" + encodeURIComponent(track.slug) + "/");
  }

  function releaseShareUrl(track) {
    return canonicalUrl("album/" + encodeURIComponent(track.slug) + "/");
  }

  function singleUrl(track, index) {
    if (track.trackCount === 1) {
      return releaseUrl(track);
    }
    return rootUrl(
      "single/" + encodeURIComponent(track.slug) + "/" + encodeURIComponent(songSlug(track, index)) + "/"
    );
  }

  function singleShareUrl(track, index) {
    if (track.trackCount === 1) {
      return releaseShareUrl(track);
    }
    return canonicalUrl(
      "single/" + encodeURIComponent(track.slug) + "/" + encodeURIComponent(songSlug(track, index)) + "/"
    );
  }

  function trackMeta(track) {
    return [releaseTypeLabel(track.releaseType), formatDate(track.released), track.genre, track.length]
      .filter(Boolean)
      .join(" / ");
  }

  function songMeta(song) {
    const meta = ["单曲", formatDate(song.release.released), song.release.genre];
    if (song.release.trackCount === 1 && song.release.length) {
      meta.push(song.release.length);
    }
    return meta.filter(Boolean).join(" / ");
  }

  function coverFor(track) {
    return rootUrl(track.cover || site.banner);
  }

  function optimizedCoverFor(track, width) {
    return rootUrl("assets/covers/optimized/" + encodeURIComponent(track.slug) + "-" + width + ".webp");
  }

  function configureCoverImage(image, track, options) {
    const settings = options || {};
    image.src = coverFor(track);
    image.srcset =
      optimizedCoverFor(track, 160) +
      " 160w, " +
      optimizedCoverFor(track, 480) +
      " 480w, " +
      optimizedCoverFor(track, 800) +
      " 800w";
    image.sizes = settings.sizes || "100vw";
    image.width = 800;
    image.height = 800;
    image.alt = settings.alt || releaseTitle(track) + " 封面";
    image.decoding = "async";
    image.loading = settings.loading || "lazy";
    if (settings.fetchPriority) {
      image.fetchPriority = settings.fetchPriority;
    }
  }

  function searchUrl(base, title) {
    return base + encodeURIComponent((site.platformSearchName || site.artistName) + " " + title);
  }

  function searchLinksForSong(song) {
    const title = song.title;
    const neteaseTitle = song.titleZh || song.title;
    return [
      {
        label: "Apple Music",
        url: song.release.appleSongUrls?.[song.index] || searchUrl("https://music.apple.com/us/search?term=", title),
        primary: true
      },
      {
        label: "YouTube Music",
        url: searchUrl("https://music.youtube.com/search?q=", title)
      },
      {
        label: "Spotify",
        url: song.release.spotifySongUrls?.[song.index] || searchUrl("https://open.spotify.com/search/", title)
      },
      {
        label: "QQ 音乐",
        url: song.qqUrl || searchUrl("https://y.qq.com/n/ryqq/search?w=", title) + "&t=song"
      },
      {
        label: "网易云",
        url: searchUrl("https://music.163.com/#/search/m/?s=", neteaseTitle)
      }
    ];
  }

  function songAt(track, index) {
    const names = trackNamesFor(track);
    const safeIndex = Math.max(0, Math.min(index, names.length - 1));
    return {
      release: track,
      index: safeIndex,
      slug: songSlug(track, safeIndex),
      title: names[safeIndex],
      titleZh: track.trackNamesZh && track.trackNamesZh[safeIndex],
      youtubeId: track.youtubeIds && track.youtubeIds[safeIndex],
      qqUrl: track.qqSongUrls && track.qqSongUrls[safeIndex]
    };
  }

  function allSongs() {
    return site.tracks.flatMap((track) => {
      return trackNamesFor(track).map((name, index) => songAt(track, index));
    });
  }

  function songTitle(song) {
    return pairedTitle(song.title, song.titleZh);
  }

  function songPlatformLinks(song) {
    if (song.release.songLinks?.[song.index]) {
      return song.release.songLinks[song.index];
    }
    if (song.release.trackCount === 1) {
      return song.release.links;
    }
    if (song.release.links && song.release.links.length === 1) {
      return song.release.links;
    }
    return searchLinksForSong(song);
  }

  function youtubeEmbedUrl(videoId) {
    return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?rel=0";
  }

  function renderMusicVideo(song) {
    const section = byId("music-video-section");
    const frame = byId("music-video-frame");
    if (!section || !frame) {
      return;
    }

    clear(frame);
    if (!song.youtubeId) {
      section.hidden = true;
      return;
    }

    const iframe = el("iframe");
    iframe.src = youtubeEmbedUrl(song.youtubeId);
    iframe.title = songTitle(song) + " MV";
    iframe.loading = "lazy";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    frame.append(iframe);
    section.hidden = false;
  }

  function renderTags(tags) {
    const list = el("div", "tag-list");
    tags.forEach((tag) => {
      list.append(el("span", "tag", tag));
    });
    return list;
  }

  function renderReleaseCard(track, options) {
    const card = el(
      "article",
      options && options.compact ? "release-card compact-card" : "release-card"
    );

    const art = el("img", "release-art");
    configureCoverImage(art, track, {
      alt: releaseTitle(track) + " 封面",
      sizes:
        options && options.compact
          ? "(max-width: 720px) calc(100vw - 40px), 340px"
          : "(max-width: 720px) calc(100vw - 40px), (max-width: 980px) calc(50vw - 50px), 360px"
    });
    const artFrame = el("div", "release-art-frame");
    artFrame.append(art);
    card.append(artFrame);

    const body = el("div", "release-card-body");
    body.append(el("p", "release-type", releaseTypeLabel(track.releaseType)));
    body.append(el("h3", "", releaseTitle(track)));
    body.append(el("p", "release-meta", trackMeta(track)));

    if (!options || !options.compact) {
      if (track.description) {
        body.append(el("p", "release-description", track.description));
      }
      body.append(renderTags(track.tags));
    }

    const actions = el("div", "card-actions");
    actions.append(internalLink("专辑详情", releaseUrl(track), "button button-small"));
    body.append(actions);
    card.append(body);
    return card;
  }

  function renderTrackList(container, track) {
    clear(container);
    trackNamesFor(track).forEach((name, index) => {
      const song = songAt(track, index);
      const item = internalLink("", singleUrl(track, index), "track-list-item");

      item.append(el("span", "track-number", String(index + 1).padStart(2, "0")));
      item.append(el("span", "track-title", trackName(track, name, index)));
      item.append(el("span", "track-action", track.trackCount === 1 ? "当前作品" : "单曲页"));
      container.append(item);
    });
  }

  function renderPlatformLinks(container, links, context) {
    clear(container);
    links.forEach((item, index) => {
      const node = link("", item.url, "platform-link");
      const slug = platformSlug(item.label);
      const label = el("span", "platform-name");
      const icon = platformIcon(item.label);

      node.dataset.analyticsEvent = "platform_clickthrough";
      node.dataset.platform = slug;
      node.dataset.linkScope = context.scope;
      node.addEventListener("click", () => {
        trackPlatformClickthrough(item, context, index);
      });

      if (icon) {
        const iconWrap = el("span", "platform-logo platform-logo-" + slug);
        const image = el("img");
        image.src = icon;
        image.alt = "";
        image.width = 22;
        image.height = 22;
        image.loading = "lazy";
        image.decoding = "async";
        iconWrap.append(image);
        label.append(iconWrap);
      }

      label.append(el("span", "platform-label", item.label));
      node.append(label);
      container.append(node);
    });
  }

  function renderHome() {
    const releaseGrid = byId("release-grid");
    const artistLinks = byId("artist-links");

    clear(releaseGrid);
    site.tracks.forEach((track) => {
      releaseGrid.append(renderReleaseCard(track));
    });

    renderPlatformLinks(artistLinks, site.artistLinks, {
      scope: "artist"
    });
  }

  function selectedTrack() {
    const params = new URLSearchParams(window.location.search);
    const slug =
      document.body.dataset.track || params.get("track") || window.location.hash.replace("#", "");
    return site.tracks.find((track) => track.slug === slug) || site.tracks[0];
  }

  function selectedSingle() {
    const params = new URLSearchParams(window.location.search);
    const releaseSlug =
      document.body.dataset.release || params.get("release") || params.get("track") || "";
    const track = site.tracks.find((item) => item.slug === releaseSlug) || site.tracks[0];
    const value = document.body.dataset.song || params.get("song") || params.get("index");
    const names = trackNamesFor(track);

    if (!value) {
      return songAt(track, 0);
    }

    const numeric = Number(value);
    if (Number.isInteger(numeric)) {
      if (numeric >= 1 && numeric <= names.length) {
        return songAt(track, numeric - 1);
      }
      if (numeric >= 0 && numeric < names.length) {
        return songAt(track, numeric);
      }
    }

    const index = names.findIndex((name, itemIndex) => {
      return name && songSlug(track, itemIndex) === value;
    });
    return songAt(track, index === -1 ? 0 : index);
  }

  function attachCopyButton(button, share, defaultText) {
    if (!button) {
      return;
    }
    const label = button.querySelector(".share-label") || button;
    const setLabel = (text) => {
      label.textContent = text;
    };
    button.addEventListener("click", () => {
      if (!navigator.clipboard) {
        setLabel(tr("未复制", "Copy failed"));
        return;
      }
      navigator.clipboard
        .writeText(share)
        .then(() => {
          setLabel(tr("已复制", "Copied"));
          window.setTimeout(() => {
            setLabel(defaultText);
          }, 1600);
        })
        .catch(() => {
          setLabel(tr("未复制", "Copy failed"));
        });
    });
  }

  function renderSong() {
    const track = selectedTrack();
    if (!document.body.dataset.track && new URLSearchParams(window.location.search).has("track")) {
      window.location.replace(releaseUrl(track));
      return;
    }
    const share = releaseShareUrl(track);
    const title = releaseTitle(track);

    document.title = title + " | " + site.artistName;
    byId("song-type").textContent = releaseTypeLabel(track.releaseType);
    byId("song-title").textContent = title;
    byId("song-meta").textContent = trackMeta(track);
    byId("song-description").textContent = track.description || "";

    const art = document.querySelector(".song-art");
    if (art) {
      configureCoverImage(art, track, {
        alt: title + " 封面",
        fetchPriority: "high",
        loading: "eager",
        sizes: "(max-width: 980px) calc(100vw - 40px), 420px"
      });
    }

    const trackList = byId("track-list");
    if (trackList) {
      renderTrackList(trackList, track);
    }

    renderPlatformLinks(byId("song-links"), track.links, {
      scope: "release",
      releaseSlug: track.slug,
      releaseTitle: releaseTitle(track)
    });

    const copy = byId("copy-share-link");
    attachCopyButton(copy, share, "分享");

    const more = byId("more-releases-grid");
    clear(more);
    site.tracks
      .filter((item) => item.slug !== track.slug)
      .slice(0, 3)
      .forEach((item) => {
        more.append(renderReleaseCard(item, { compact: true }));
      });
  }

  function renderSingle() {
    const song = selectedSingle();
    const track = song.release;
    if (!document.body.dataset.release && window.location.search) {
      window.location.replace(singleUrl(track, song.index));
      return;
    }
    const share = singleShareUrl(track, song.index);
    const title = songTitle(song);

    document.title = title + " - 单曲 | " + site.artistName;
    byId("song-type").textContent = "单曲";
    byId("song-title").textContent = title;
    byId("song-meta").textContent = songMeta(song);

    const description = byId("song-description");
    if (description && !description.textContent.trim()) {
      description.textContent =
        track.trackCount === 1
          ? track.description || ""
          : title +
            " 是 " +
            site.artistName +
            " 收录于《" +
            releaseTitle(track) +
            "》的第 " +
            String(song.index + 1) +
            " 首作品。";
    }

    const releaseLink = byId("single-release-link");
    if (releaseLink) {
      releaseLink.href = releaseUrl(track);
      releaseLink.textContent = "收录于 " + releaseTitle(track);
    }

    const art = document.querySelector(".song-art");
    if (art) {
      configureCoverImage(art, track, {
        alt: title + " 封面",
        fetchPriority: "high",
        loading: "eager",
        sizes: "(max-width: 980px) calc(100vw - 40px), 420px"
      });
    }

    renderMusicVideo(song);
    renderPlatformLinks(byId("song-links"), songPlatformLinks(song), {
      scope: "song",
      releaseSlug: track.slug,
      releaseTitle: releaseTitle(track),
      songSlug: song.slug,
      songTitle: title
    });
    attachCopyButton(byId("copy-share-link"), share, "分享");

    const more = byId("more-releases-grid");
    clear(more);
    allSongs()
      .filter((item) => item.release.slug !== track.slug || item.index !== song.index)
      .slice(0, 4)
      .forEach((item) => {
        const card = el("article", "single-card");
        const cardLink = internalLink("", singleUrl(item.release, item.index), "single-card-link");
        const thumb = el("img", "single-card-art");
        configureCoverImage(thumb, item.release, {
          alt: "",
          sizes: "74px"
        });
        cardLink.append(thumb);

        const text = el("span", "single-card-copy");
        text.append(el("span", "single-card-title", songTitle(item)));
        text.append(el("span", "single-card-release", releaseTitle(item.release)));
        cardLink.append(text);
        card.append(cardLink);
        more.append(card);
      });
  }

  function initHomeInteractions() {
    const chapterMeta = {
      all: {
        coord: "CHAPTER 00 / ALL COORDINATES",
        title: "全部作品 · Complete Monograph (31 Releases / 56 Songs)",
        quote: "“外层是理性的工程师语法，内里是温热、未全熟的生命余温。”",
        essay:
          "横跨新古典、硬摇滚、蒸汽波、布鲁斯、深屋与原声民谣。每一张封面都是一幅高肌理的视觉切片，点击任意黑胶卡片可切换至顶部唱机或进入独立装帧页。"
      },
      slope: {
        coord: "CHAPTER 01 / 47.4204° N · SNOW LINE & ALTITUDE",
        title: "雪线与越界 · Slope & Escape (7 Releases / 20 Songs)",
        quote: "“Skip the meeting, catch the first chair — 把未读邮件留在山谷，向粉雪与冷烟俯冲。”",
        essay:
          "从《Cold Smoke, Warm Blood》的十曲概念长篇，到《20cm》《Powder Flu》与《Duck the Rope》，这是雪镜起雾、引擎轰鸣、越过边界绳索的肾上腺素档案。"
      },
      paws: {
        coord: "CHAPTER 02 / 02:37 AM · PAWS & MIDNIGHT",
        title: "毛茸茸的昼夜 · Paws & 2:37 AM (10 Releases / 13 Songs)",
        quote: "“世界睡着之后，走廊尽头亮着一双眼睛，把普通的夜晚变成秘密派对。”",
        essay:
          "献给猫咪、秋田犬 Mango 与深夜两点三十七分的跑酷。包含 6 首圣诞动物颂歌《Six Tails of Christmas》、布鲁斯犯罪现场《The Perfect Crime》与雨夜窗台《Kitten Rain》。"
      },
      rain: {
        coord: "CHAPTER 03 / 47.6062° N · PNW RAIN, TIDES & DAILY EPICS",
        title: "雨城与荒诞日常 · PNW Rain, Tides & Daily Epics (8 Releases / 12 Songs)",
        quote: "“西雅图的雨、普吉特海湾的渡轮，以及被重金属吉他无限放大的日常微观危机。”",
        essay:
          "一面是《Rain of Two Cities》《Plum Rain》《Breathing Room》的潮湿新古典与合成器薄雾；另一面是《Razor Sharp》《Collapse》《Pull to Refresh》用史诗摇滚解构当代生活的黑色幽默。"
      },
      kin: {
        coord: "CHAPTER 04 / CONSTANTS · TIMEZONES & BONDS",
        title: "时区变量与老友常数 · Variables & Constants (6 Releases / 11 Songs)",
        quote: "“纵使隔着太平洋的时差与各自改写的人生分支，有些名字始终是不可覆写的常数。”",
        essay:
          "收录五曲温情 EP《Long Years With You（长年有你）》、学术生涯暗喻《Solo Author》、跨越山海的《Return and Distance》与《Half a Step Behind》。"
      }
    };

    const releaseGrid = byId("release-grid");
    const cards = releaseGrid ? [...releaseGrid.querySelectorAll(".release-card")] : [];
    const chapterTabs = [...document.querySelectorAll("[data-filter-chapter]")];
    const genrePills = [...document.querySelectorAll("[data-filter-genre]")];
    const searchInput = byId("archive-search");
    const countStatus = byId("archive-count-status");
    const emptyState = byId("archive-empty-state");
    const resetBtn = byId("reset-archive-filters");
    const viewModeBtns = [...document.querySelectorAll("[data-view-mode]")];

    let activeChapter = "all";
    let activeGenre = "all";
    let searchQuery = "";

    function updateChapterBanner(chapterKey) {
      const info = chapterMeta[chapterKey] || chapterMeta.all;
      const coord = byId("clb-coord");
      const title = byId("clb-title");
      const quote = byId("clb-quote");
      const essay = byId("clb-essay");
      if (coord) coord.textContent = info.coord;
      if (title) title.textContent = info.title;
      if (quote) quote.textContent = info.quote;
      if (essay) essay.textContent = info.essay;
    }

    function applyArchiveFilters() {
      let visibleCount = 0;
      const genreTargets =
        activeGenre === "all"
          ? null
          : activeGenre.split(",").map((g) => g.trim().toLowerCase());

      cards.forEach((card) => {
        const cardChapter = card.dataset.chapter || "all";
        const cardGenre = (card.dataset.genre || "").toLowerCase();
        const cardSearch = (card.dataset.search || "").toLowerCase();

        const matchChapter = activeChapter === "all" || cardChapter === activeChapter;
        const matchGenre = !genreTargets || genreTargets.includes(cardGenre);
        const matchSearch = !searchQuery || cardSearch.includes(searchQuery);

        const visible = matchChapter && matchGenre && matchSearch;
        card.hidden = !visible;
        if (visible) {
          visibleCount += 1;
        }
      });

      if (countStatus) {
        countStatus.textContent =
          visibleCount === cards.length
            ? "全部 " + cards.length + " 张发行"
            : "筛选出 " + visibleCount + " / " + cards.length + " 张发行";
      }
      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
      }
    }

    function setChapterFilter(chapterKey) {
      activeChapter = chapterKey || "all";
      chapterTabs.forEach((tab) => {
        const isCurrent = tab.dataset.filterChapter === activeChapter;
        tab.classList.toggle("is-active", isCurrent);
        tab.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });
      updateChapterBanner(activeChapter);
      applyArchiveFilters();
    }

    chapterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        setChapterFilter(tab.dataset.filterChapter);
      });
    });

    document.querySelectorAll("[data-jump-chapter]").forEach((cardBtn) => {
      cardBtn.addEventListener("click", () => {
        const targetChapter = cardBtn.dataset.jumpChapter;
        setChapterFilter(targetChapter);
        const releasesSection = byId("releases");
        if (releasesSection) {
          releasesSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    genrePills.forEach((pill) => {
      pill.addEventListener("click", () => {
        activeGenre = pill.dataset.filterGenre || "all";
        genrePills.forEach((item) => {
          item.classList.toggle("is-active", item === pill);
        });
        applyArchiveFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        applyArchiveFilters();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        activeGenre = "all";
        searchQuery = "";
        if (searchInput) {
          searchInput.value = "";
        }
        genrePills.forEach((item) => {
          item.classList.toggle("is-active", item.dataset.filterGenre === "all");
        });
        setChapterFilter("all");
      });
    }

    viewModeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.viewMode || "gallery";
        if (releaseGrid) {
          releaseGrid.dataset.viewMode = mode;
        }
        viewModeBtns.forEach((item) => {
          item.classList.toggle("is-active", item === btn);
        });
      });
    });

    // Interactive Turntable Console
    const turntableHero = byId("turntable");
    const ttSelectBtns = [...document.querySelectorAll("[data-turntable-select]")];

    function loadReleaseOntoTurntable(slug, shouldScroll) {
      const targetCard = cards.find((c) => c.dataset.slug === slug);
      if (!targetCard) {
        return;
      }

      const data = targetCard.dataset;
      const cardImg = targetCard.querySelector(".release-art");
      const descNode = targetCard.querySelector(".release-description");
      const drawerPills = [...targetCard.querySelectorAll(".card-track-pill")];

      if (turntableHero && data.cover) {
        turntableHero.style.setProperty("--hero-ambient-cover", "url('" + data.cover + "')");
      }

      const ttCoverImg = byId("tt-cover-img");
      if (ttCoverImg && cardImg) {
        ttCoverImg.src = cardImg.getAttribute("src") || data.cover;
        const srcset = cardImg.getAttribute("srcset");
        if (srcset) {
          ttCoverImg.setAttribute("srcset", srcset);
        }
        ttCoverImg.alt = (data.title || "") + " 封面";
      }

      const ttVinylLabel = byId("tt-vinyl-label");
      if (ttVinylLabel && data.cover) {
        ttVinylLabel.src = data.cover;
      }

      const ttCatalog = byId("tt-catalog");
      if (ttCatalog) {
        ttCatalog.textContent = (data.catalog || "MRC") + " · ON PLATTER";
      }

      const ttChapter = byId("tt-chapter");
      if (ttChapter) {
        ttChapter.textContent = "CHAPTER · " + (data.chapterLabel || "");
      }

      const ttMeta = byId("tt-meta");
      if (ttMeta) {
        ttMeta.textContent = [
          data.type,
          data.date,
          data.genre,
          data.length,
          data.tracks ? data.tracks + (Number(data.tracks) > 1 ? " Tracks" : " Track") : ""
        ]
          .filter(Boolean)
          .join(" / ");
      }

      const ttTitle = byId("tt-title");
      if (ttTitle) {
        ttTitle.textContent = data.title || "";
      }

      const ttDesc = byId("tt-desc");
      if (ttDesc) {
        ttDesc.textContent = descNode ? descNode.textContent : "";
      }

      const ttDetailLink = byId("tt-detail-link");
      if (ttDetailLink && data.url) {
        ttDetailLink.href = data.url;
      }

      const ttTracks = byId("tt-tracks");
      if (ttTracks) {
        clear(ttTracks);
        if (drawerPills.length > 0) {
          drawerPills.forEach((pill, idx) => {
            const a = el("a", "tt-track-pill");
            a.href = pill.getAttribute("href") || data.url || "#";
            const numSpan = el("span", "", String(idx + 1).padStart(2, "0"));
            const nameNode = pill.querySelector(".card-track-name");
            a.append(numSpan);
            a.append(document.createTextNode(" " + (nameNode ? nameNode.textContent : "")));
            ttTracks.append(a);
          });
        } else {
          const a = el("a", "tt-track-pill");
          a.href = data.url || "#";
          const numSpan = el("span", "", "01");
          a.append(numSpan);
          a.append(document.createTextNode(" " + (data.title || "")));
          ttTracks.append(a);
        }
      }

      ttSelectBtns.forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.turntableSelect === slug);
      });

      if (shouldScroll && turntableHero) {
        turntableHero.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    ttSelectBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.dataset.turntableSelect;
        const fromCard = btn.classList.contains("turntable-load-btn");
        loadReleaseOntoTurntable(slug, fromCard);
      });
    });

    // Master Tape Index filter
    const mtrRows = [...document.querySelectorAll("#master-track-body .master-track-row")];
    const mtrSearch = byId("master-track-search");
    const mtrBtns = [...document.querySelectorAll("[data-mtr-chapter]")];
    let mtrChapter = "all";
    let mtrQuery = "";

    function applyMasterTrackFilter() {
      mtrRows.forEach((row) => {
        const chMatch = mtrChapter === "all" || row.dataset.chapter === mtrChapter;
        const qMatch = !mtrQuery || (row.dataset.trackSearch || "").includes(mtrQuery);
        row.hidden = !(chMatch && qMatch);
      });
    }

    mtrBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mtrChapter = btn.dataset.mtrChapter || "all";
        mtrBtns.forEach((item) => item.classList.toggle("is-active", item === btn));
        applyMasterTrackFilter();
      });
    });

    if (mtrSearch) {
      mtrSearch.addEventListener("input", () => {
        mtrQuery = mtrSearch.value.trim().toLowerCase();
        applyMasterTrackFilter();
      });
    }
  }

  function initRecordCrate() {
    const browser = byId("crate-browser");
    const dialog = byId("crate-dialog");
    const data = byId("mrc-sota-catalog");
    if (!browser || !dialog?.showModal || !data) return false;
    let catalog;
    try {
      catalog = JSON.parse(data.textContent);
    } catch {
      return false;
    }
    const { releases, artistLinks, chapters } = catalog;
    if (!releases?.length) return false;

    const stage = browser.querySelector(".crate-stage");
    const track = browser.querySelector(".crate-track");
    const main = browser.querySelector(".crate-main");
    const reader = byId("record-reader");
    const identity = browser.querySelector(".record-identity");
    const actions = browser.querySelector(".record-actions");
    const more = browser.querySelector(".record-more");
    const indexBar = browser.querySelector(".crate-index");
    const fold = byId("crate-fold");
    const stacked = matchMedia("(max-width: 719px)");
    const title = byId("record-title");
    const meta = byId("record-meta");
    const openButton = byId("record-details");
    const scrub = byId("crate-scrub");
    const marks = browser.querySelector(".index-marks");
    const tip = browser.querySelector(".index-tip");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const languageSwitch = byId("crate-language");
    const homeTitle = () => tr("medium rare code（半熟代码）｜独立音乐人官方网站",
      "medium rare code | Independent music from Seattle");
    const chapterName = ch => tr(
      { all: "全部", slope: "雪线", paws: "昼夜", rain: "雨城", kin: "常数" }[ch.id] || ch.title,
      { all: "All", slope: "Snow", paws: "Paws", rain: "Rain", kin: "Kin" }[ch.id] || ch.titleEn
    );
    const typeLabel = release => tr(release.typeLabel, release.releaseType);
    const trackName = song => tr(song.fullTitle, song.titleEn);
    const chapterTitle = release => tr(release.chapterTitle, release.chapterTitleEn);
    const trackCount = n => tr(n + " 首", n + (n === 1 ? " track" : " tracks"));
    const pageUrl = path => tr("/", "/en/") + path;
    const audioLanguage = song => catalog.languages[song.language][tr("zh", "en")];
    const releaseLanguages = release => [...new Set(release.songs.map(audioLanguage))].join(tr("、", " / "));
    const available = chapters.filter(ch => ch.id === "all" || releases.some(r => r.chapterId === ch.id));
    const entries = releases.flatMap(release => release.songs.map(song => ({ release, song })));
    const pad = n => String(n).padStart(2, "0");
    const svgPaths = {
      search: "M20.5 20.5 16 16 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0",
      list: "M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5",
      prev: "m15 5-7 7 7 7",
      next: "m9 5 7 7-7 7",
      back: "M20 12H4m7-7-7 7 7 7",
      cross: "M5 5l14 14M5 19 19 5",
      down: "m5 9 7 7 7-7",
      link: "M6 18 18 6M6 6h12v12",
      copy: "M9 9h11v12H9zM5 16H3V3h11v2",
      check: "m4 12 5 5L20 6",
      play: "M7 4v16l13-8z",
      phones: "M3 15v-3a9 9 0 0 1 18 0v3m-18 0a2 2 0 0 1 2-2h2v7H5a2 2 0 0 1-2-2zm18 0a2 2 0 0 0-2-2h-2v7h2a2 2 0 0 0 2-2z"
    };

    function icon(key) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.classList.add("crate-icon");
      const path = document.createElementNS(svg.namespaceURI, "path");
      path.setAttribute("d", svgPaths[key]);
      svg.append(path);
      return svg;
    }

    function button(label, className, action, glyph) {
      const btn = el("button", className, label);
      btn.type = "button";
      if (glyph) btn.prepend(icon(glyph));
      btn.addEventListener("click", action);
      return btn;
    }

    function iconButton(label, glyph, action) {
      const btn = button("", "icon-button", action, glyph);
      btn.title = label;
      btn.setAttribute("aria-label", label);
      return btn;
    }

    function artwork(src, size, className) {
      const img = el("img", className);
      img.src = src;
      img.width = img.height = size;
      img.alt = "";
      img.draggable = false;
      img.decoding = "async";
      return img;
    }

    // Keep platform destinations and analytics identical to the canonical pages.
    function outlets(parent, release, song, labelled = false) {
      const links = song?.links || release?.links || artistLinks;
      const context = {
        scope: song ? "song" : release ? "release" : "artist",
        releaseSlug: release?.slug, releaseTitle: release?.fullTitle,
        songSlug: song?.slug, songTitle: song?.fullTitle
      };
      parent.replaceChildren(...links.map((item, index) => {
        const search = /[/#]search(?:[/?]|$)/.test(item.url);
        const label = tr(item.label === "网易云" ? "网易云音乐" : item.label,
          { "网易云": "NetEase Cloud Music", "QQ 音乐": "QQ Music" }[item.label] || item.label);
        const action = search ? tr("搜索", "Search") : tr("收听", "Listen");
        const anchor = link("", item.url, "outlet");
        anchor.title = tr("在 " + label + " " + action, action + " on " + label);
        anchor.setAttribute("aria-label", anchor.title);
        anchor.append(artwork(platformIcon(item.label), 22, ""));
        if (labelled) {
          anchor.append(el("span", "", label), el("span", "outlet-action", action), icon(search ? "search" : "link"));
        } else {
          anchor.dataset.tip = anchor.title;
        }
        anchor.addEventListener("click", () => trackPlatformClickthrough(item, context, index));
        return anchor;
      }));
    }

    // The first slot is the newest release in the current chapter.
    let records = releases;
    let position = 0;
    let destination = 0;
    let active;
    let frame = 0;
    let lastFrame = 0;
    let wheelTimer;
    let drag;
    let suppressClick = false;
    let reading = false;
    let readerFocus;
    let syncingRoute = false;
    const clampSlot = n => Math.max(0, Math.min(n, records.length - 1));

    const sleeves = new Map(releases.map(release => {
      const node = button("", "record-sleeve", () => {
        if (suppressClick) return;
        if (release === active) toggleReader();
        else seek(records.indexOf(release));
      });
      node.setAttribute("aria-label", release.fullTitle);
      node.tabIndex = -1;
      const tab = el("span", "sleeve-tab");
      const disc = el("span", "vinyl");
      const label = el("span", "vinyl-center");
      disc.append(label);
      const face = el("span", "sleeve-face");
      const cover = el("img");
      cover.width = cover.height = 800;
      cover.alt = "";
      cover.draggable = false;
      cover.decoding = "async";
      face.append(cover);
      node.append(disc, face, tab);
      node.hidden = true;
      track.append(node);
      return [release, { node, cover, label, tab }];
    }));

    // Read only the active artwork. The light fades between palettes in CSS.
    const palettes = new Map();
    function light(release) {
      const img = sleeves.get(release).cover;
      if (!img.complete || !img.naturalWidth) {
        img.onload = () => { if (release === active) light(release); };
        return;
      }
      if (!palettes.has(release)) {
        const canvas = el("canvas");
        canvas.width = canvas.height = 10;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 10, 10);
        const pixels = ctx.getImageData(0, 0, 10, 10).data;
        const rgb = [0, 0, 0];
        for (let i = 0; i < pixels.length; i += 4) {
          for (let j = 0; j < 3; j++) rgb[j] += pixels[i + j];
        }
        const peak = Math.max(...rgb, 1);
        palettes.set(release, rgb.map(n => Math.round(160 * n / peak)).join(" "));
      }
      browser.style.setProperty("--light", palettes.get(release));
    }

    function displayArt(release, distance) {
      const { node, cover, label } = sleeves.get(release);
      if (distance > 7.5) {
        node.hidden = true;
        return;
      }
      node.hidden = false;
      const src = distance < 0.55 ? release.cover800 : release.cover480;
      if (!cover.src || (distance < 0.55 && cover.getAttribute("src") !== src)) {
        cover.fetchPriority = distance < 0.55 ? "high" : "low";
        cover.src = src;
        node.style.setProperty("--art", "url('" + src + "')");
      }
      if (distance < 1 && !label.style.backgroundImage) {
        label.style.backgroundImage = "var(--art)";
      }
    }

    function updateCaption(relabel = false) {
      const slot = Math.round(position);
      const release = records[slot];
      if (release === active && !relabel) return;
      const direction = active ? Math.sign(slot - records.indexOf(active)) : 0;
      const change = direction && !reduced.matches && !syncingRoute;
      const oldTrack = change && track.getBoundingClientRect();
      if (active && !relabel) {
        const previous = sleeves.get(active).node;
        previous.classList.remove("selected");
        previous.setAttribute("aria-hidden", "true");
        previous.removeAttribute("aria-expanded");
      }
      active = release;
      const selected = sleeves.get(release).node;
      cancelMotion(selected);
      selected.classList.add("selected");
      selected.removeAttribute("aria-hidden");
      updateDisclosure();
      const edition = release.title.match(/ (\([^()]+\))$/);
      title.textContent = edition ? release.title.slice(0, edition.index + 1) : release.title;
      if (edition) title.append(el("span", "release-edition", edition[1]));
      title.classList.toggle("long-name", release.title.length > 27);
      const parts = [release.titleZh, release.genre, release.released.replaceAll("-", "."),
        release.songs.length > 1 ? trackCount(release.songs.length) : "", release.length].filter(Boolean);
      meta.replaceChildren(...parts.map(value => el("span", "", value)));
      const audio = el("span", "audio-language", releaseLanguages(release));
      audio.title = tr("录音语种", "Recording language");
      meta.append(audio);
      openButton.replaceChildren(icon("list"), release.songs.length > 1 ?
        tr("曲目与详情", "Tracks & notes") : tr("作品详情", "Details"));
      outlets(byId("record-outlets"), release);
      previous.disabled = slot === 0;
      next.disabled = slot === records.length - 1;
      byId("crate-count").replaceChildren(el("b", "", pad(slot + 1)), " / " + pad(records.length));
      if (!scrub.matches(":active")) scrub.value = slot + 1;
      scrub.setAttribute("aria-valuetext", (slot + 1) + " / " + records.length + " " + tr(release.fullTitle, release.title));
      [...marks.children].forEach((mark, i) => mark.classList.toggle("current", i === slot));
      light(release);
      if (reading && !relabel && !syncingRoute && !dialog.open) {
        // Browsing with the sleeve open stays in a single history entry.
        route = baseUrl + "#crate:" + active.slug;
        history.replaceState(history.state, "", route);
        languageSwitch.href = tr("/en/", "/") + location.search + location.hash;
        fillReader(release, null, direction);
      }
      if (change) {
        // A title wrapping to another line must not jolt the spinning record.
        const fresh = track.getBoundingClientRect();
        if (Math.abs(fresh.top - oldTrack.top) > 1 || Math.abs(fresh.width - oldTrack.width) > 1) {
          cancelMotion(track);
          glideFrom(track, oldTrack, track.getBoundingClientRect(), 245);
        }
        reveal(identity.firstElementChild, direction * 12, 0, 185);
        reveal(meta, direction * 8, 0, 210);
      }
    }

    function paint() {
      const mobile = window.innerWidth < 720;
      records.forEach((release, index) => {
        const offset = index - position;
        const distance = Math.abs(offset);
        const { node } = sleeves.get(release);
        displayArt(release, distance);
        if (node.hidden) return;
        const fan = Math.min(distance, 1);
        const side = offset > 0 ? 1 : -1;
        const rest = mobile ? -0.10 : -0.18;
        const spread = mobile ? 0.26 : 0.31;
        const edge = mobile ? (side < 0 ? -0.58 : 0.71) : (side < 0 ? -0.84 : 0.89);
        const x = rest * (1 - fan) + edge * fan + offset * spread;
        const angle = -side * fan * (mobile ? 54 : 58);
        const z = -(0.54 * fan + 0.18 * distance);
        const opacity = Math.min(1, 7.5 - distance);
        node.style.setProperty("--alpha", opacity);
        node.style.setProperty("--near", Math.min(1, Math.max(0, (1 - distance) * 1.55)));
        node.style.setProperty("--side", side);
        node.style.pointerEvents = opacity > 0.15 ? "" : "none";
        node.style.zIndex = String(100 - Math.round(distance * 10));
        node.style.setProperty("--shade", Math.min(0.8, fan * 0.22 + distance * 0.084));
        node.style.transform = "translate3d(" + (x * 100) + "%, 0, calc(var(--size) * " + z +
          ")) rotateY(" + angle + "deg)";
      });
      updateCaption();
    }

    function animate(now) {
      frame = 0;
      const dt = Math.min(48, now - lastFrame);
      lastFrame = now;
      const delta = destination - position;
      if (reduced.matches || Math.abs(delta) < 0.001) {
        position = destination;
      } else {
        position += delta * (1 - Math.exp(-dt / (drag ? 30 : 86)));
        frame = requestAnimationFrame(animate);
      }
      paint();
    }

    function move(slot) {
      const target = clampSlot(slot);
      if (target === destination) return;
      destination = target;
      if (!frame) {
        lastFrame = performance.now() - 16;
        frame = requestAnimationFrame(animate);
      }
    }

    function seek(slot) {
      if (Math.abs(slot - position) > 2) jump(slot);
      else move(slot);
    }

    function jump(slot) {
      clearTimeout(wheelTimer);
      cancelAnimationFrame(frame);
      frame = 0;
      destination = position = clampSlot(slot);
      paint();
    }

    function step(direction) {
      move(Math.round(destination) + direction);
    }

    const filters = available.map(ch => {
      const btn = button("", "chapter-button", () => setChapter(ch.id));
      byId("crate-chapters").append(btn);
      return btn;
    });

    function setChapter(id, selected) {
      const previousIndex = filters.findIndex(btn => btn.getAttribute("aria-pressed") === "true");
      records = id === "all" ? releases : releases.filter(r => r.chapterId === id);
      filters.forEach((btn, i) => btn.setAttribute("aria-pressed", String(available[i].id === id)));
      for (const { node } of sleeves.values()) {
        node.hidden = true;
        node.setAttribute("aria-hidden", "true");
        node.classList.remove("selected");
      }
      marks.replaceChildren(...records.map(() => el("span")));
      scrub.max = records.length;
      active = null;
      jump(selected ? records.indexOf(selected) : 0);
      if (previousIndex >= 0 && !selected && !dialog.open) {
        const direction = Math.sign(available.findIndex(ch => ch.id === id) - previousIndex);
        if (!direction) return;
        reveal(stage, direction * 32, 0, 270);
        reveal(identity, direction * 14, 0, 230);
        if (reading) {
          main.scrollTop = 0;
          reveal(reader.querySelector(".record-layout"), direction * 22, 0, 270);
        }
      }
    }

    const previous = byId("crate-prev");
    const next = byId("crate-next");
    previous.append(icon("prev"));
    next.append(icon("next"));
    previous.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    for (const btn of [title, openButton]) btn.addEventListener("click", toggleReader);
    fold.append(icon("cross"));
    fold.addEventListener("click", () => dismiss(true));
    byId("crate-home").addEventListener("click", () => {
      if (reading) dismiss(true);
      setChapter("all");
    });
    byId("crate-search").prepend(icon("search"));
    byId("crate-search").addEventListener("click", () => openView("catalog"));
    byId("crate-bio").addEventListener("click", () => openView("bio"));
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) browser.querySelector("kbd").textContent = "Ctrl K";

    function updateTip(e) {
      const rect = scrub.getBoundingClientRect();
      const i = Math.round(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * (records.length - 1));
      tip.hidden = false;
      tip.textContent = pad(i + 1) + " · " + tr(records[i].fullTitle, records[i].title);
      tip.style.left = (100 * i / Math.max(1, records.length - 1)) + "%";
    }

    scrub.addEventListener("input", () => seek(Number(scrub.value) - 1));
    scrub.addEventListener("pointermove", updateTip);
    scrub.addEventListener("pointerleave", () => { tip.hidden = true; });
    scrub.addEventListener("pointerup", () => { tip.hidden = true; });
    browser.addEventListener("wheel", e => {
      if (e.ctrlKey || dialog.open || e.target.closest(".crate-header") ||
          document.documentElement.scrollHeight > innerHeight + 2) return;
      if (reading && (stacked.matches || !e.target.closest(".crate-stage, .crate-nav"))) return;
      e.preventDefault();
      const pixel = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      move(destination + Math.max(-1, Math.min(1, pixel * delta / 105)));
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => move(Math.round(destination)), 105);
    }, { passive: false });

    stage.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      suppressClick = false;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    stage.addEventListener("pointermove", e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (!suppressClick) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
        stage.setPointerCapture(e.pointerId);
        suppressClick = true;
        clearTimeout(wheelTimer);
      }
      // Ignore excess drag at either end so reversing direction works immediately.
      move(destination - dx / (e.pointerType === "touch" ? 88 : 122));
      drag.x = e.clientX;
    });

    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      move(Math.round(destination));
    }

    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    // Touch starts with implicit capture on the sleeve. Its loss bubbles here
    // when the stage takes over, well before the user has lifted their finger.
    stage.addEventListener("lostpointercapture", e => {
      if (e.target === stage) endDrag(e);
    });
    window.addEventListener("resize", paint);

    // Search and artist information are modal. Liner notes live in the crate.
    let returnFocus;
    const finderState = { query: "", filter: "all", index: 0, scroll: 0 };
    let route = "";
    const baseUrl = new URL(window.location.href);
    baseUrl.hash = "";
    for (const key of ["release", "track", "mode"]) baseUrl.searchParams.delete(key);

    function labelBrowser() {
      document.documentElement.lang = tr("zh-Hans", "en");
      languageSwitch.textContent = tr("EN", "中文");
      languageSwitch.href = tr("/en/", "/") + location.search + location.hash;
      languageSwitch.hreflang = languageSwitch.lang = tr("en", "zh-Hans");
      languageSwitch.title = tr("Switch to English", "切换到中文");
      languageSwitch.setAttribute("aria-label", languageSwitch.textContent + " · " + languageSwitch.title);
      byId("crate-home").title = tr("返回第一张唱片", "Go to first record");
      byId("crate-chapters").setAttribute("aria-label", tr("按章节筛选", "Browse by chapter"));
      byId("crate-search").querySelector("span").textContent = tr("搜索", "Search");
      byId("crate-bio").textContent = tr("关于", "About");
      main.setAttribute("aria-label", tr("黑胶唱片箱", "Record crate"));
      main.setAttribute("aria-roledescription", tr("轮播", "carousel"));
      byId("record-outlets").setAttribute("aria-label", tr("选择收听平台", "Choose a music service"));
      scrub.setAttribute("aria-label", tr("选择唱片，按发行时间从新到旧", "Select a record, newest to oldest"));
      for (const [node, label, key] of [[previous, tr("上一张唱片", "Previous record"), "←"],
        [next, tr("下一张唱片", "Next record"), "→"], [fold, tr("收起详情", "Close details"), "Esc"]]) {
        node.title = label + " (" + key + ")";
        node.setAttribute("aria-label", label);
      }
      filters.forEach((btn, i) => {
        const ch = available[i];
        const num = el("span", "", ch.id === "all" ? releases.length : ch.num);
        btn.title = tr(ch.title, ch.titleEn);
        btn.replaceChildren(chapterName(ch));
        if (ch.id === "all") btn.append(num);
        else btn.prepend(num);
      });
      for (const [release, sleeve] of sleeves) {
        sleeve.tab.textContent = release.catNo + " · " + typeLabel(release);
      }
    }

    function setLanguage(en) {
      english = en;
      baseUrl.pathname = pageUrl("");
      const url = new URL(location.href);
      url.pathname = baseUrl.pathname;
      history.replaceState(history.state, "", url);
      route = url.href;
      const canonical = document.querySelector('link[rel="canonical"]');
      canonical.href = new URL(baseUrl.pathname, canonical.href).href;
      labelBrowser();
      document.title = homeTitle();
      if (!active) return;
      updateCaption(true);
      if (reading) {
        const oldScroll = reader.querySelector(".panel-scroll").scrollTop;
        const top = main.scrollTop;
        const expanded = reader.querySelector(".song-toggle[aria-expanded=true]");
        const index = [...reader.querySelectorAll(".song-toggle")].indexOf(expanded);
        fillReader(active, active.songs[index]);
        reader.querySelector(".panel-scroll").scrollTop = oldScroll;
        main.scrollTop = top;
      }
    }

    languageSwitch.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      setLanguage(!english);
      rememberLanguage(document.documentElement.lang);
    });

    function openView(hash) {
      let depth = history.state?.crateDepth || 0;
      // Direct entry via /#catalog has no crate history underneath it yet.
      // Keep Back to results and Close to the cover distinct in this case too.
      if (!depth && dialog.open && dialog.classList.contains("search-panel")) {
        const searchUrl = location.href;
        history.replaceState(null, "", baseUrl + "#crate");
        history.pushState({ crateDepth: 1 }, "", searchUrl);
        depth = 1;
      }
      if (!dialog.open) returnFocus = document.activeElement;
      const state = { crateDepth: depth + 1,
        fromSearch: dialog.open && dialog.classList.contains("search-panel") };
      history.pushState(state, "", baseUrl + "#" + hash);
      renderView();
    }

    function showRecord(release, song) {
      openView("crate:" + release.slug + (song ? "/" + song.slug : ""));
    }

    function dismiss(all = false) {
      const depth = history.state?.crateDepth || 0;
      if (depth) {
        history.go(all ? -depth : -1);
      } else {
        history.replaceState(null, "", baseUrl + "#crate");
        renderView();
      }
    }

    function toolbar(label) {
      const header = el("header", "panel-bar");
      const back = button(label, "plain-action", () => dismiss(), "back");
      const close = iconButton(tr("关闭并返回唱片箱", "Close and return to record crate"), "cross", () => dismiss(true));
      header.append(back, close);
      dialog.append(header);
      return header;
    }

    function copyButton(release) {
      const url = new URL(pageUrl(release.url), document.querySelector('link[rel="canonical"]').href);
      const btn = button(tr("复制链接", "Copy link"), "plain-action", async () => {
        try {
          await navigator.clipboard.writeText(url.href);
          btn.replaceChildren(icon("check"), tr("已复制", "Copied"));
          setTimeout(() => btn.replaceChildren(icon("copy"), tr("复制链接", "Copy link")), 2000);
        } catch {
          const field = el("input", "copy-manual");
          field.readOnly = true;
          field.value = url.href;
          field.setAttribute("aria-label", tr("选中链接，手动复制", "Select and copy this link"));
          btn.replaceWith(field);
          field.select();
        }
      }, "copy");
      btn.setAttribute("aria-live", "polite");
      return btn;
    }

    function video(song) {
      const box = el("section", "music-video");
      const yt = encodeURIComponent(song.youtubeId);
      const external = link("YouTube", "https://www.youtube.com/watch?v=" + yt, "plain-action");
      external.append(icon("link"));
      const toggle = button(tr("播放 MV", "Play video"), "plain-action", () => {
        const frame = box.querySelector("iframe");
        if (frame) {
          frame.remove();
          toggle.replaceChildren(icon("play"), tr("播放 MV", "Play video"));
        } else {
          const player = el("iframe");
          player.src = "https://www.youtube-nocookie.com/embed/" + yt + "?autoplay=1&rel=0";
          player.allow = "autoplay; encrypted-media; picture-in-picture";
          player.allowFullscreen = true;
          player.title = trackName(song) + " MV";
          box.append(player);
          toggle.replaceChildren(icon("cross"), tr("关闭 MV", "Close video"));
        }
        toggle.setAttribute("aria-expanded", String(!frame));
      }, "play");
      toggle.setAttribute("aria-expanded", "false");
      box.append(toggle, external);
      return box;
    }

    function songList(release, matched) {
      const list = el("ol", "song-list");
      const rows = release.songs.map(song => {
        const item = el("li", "song-row");
        const name = internalLink(trackName(song), pageUrl(song.url), "song-link");
        name.title = tr("打开单曲页", "Open track page");
        const trackLabel = el("div", "track-label");
        trackLabel.append(name, el("span", "audio-language", audioLanguage(song)));
        const services = el("div", "song-outlets");
        services.id = "song-links-" + song.index;
        services.hidden = true;
        const toggle = button(tr("收听", "Listen"), "song-toggle", () => {
          const expand = services.hidden;
          for (const setOpen of rows) setOpen(false);
          if (expand) {
            rows[song.index](true);
            item.scrollIntoView({ block: "nearest" });
          }
        }, "phones");
        toggle.append(icon("down"));
        toggle.setAttribute("aria-label", tr("收听《" + song.fullTitle + "》", "Listen to " + song.titleEn));
        toggle.setAttribute("aria-controls", services.id);

        function expand(value) {
          services.hidden = !value;
          toggle.setAttribute("aria-expanded", String(value));
          item.classList.toggle("expanded", value);
          if (value && !services.childElementCount) {
            outlets(services, release, song, true);
            const note = tr(song.description, song.descriptionEn);
            if (note) services.prepend(el("p", "track-note", note));
          }
        }
        expand(song === matched);
        item.append(el("span", "song-number", song.numStr), trackLabel, toggle, services);
        if (song.youtubeId) item.append(video(song));
        list.append(item);
        return expand;
      });
      return list;
    }

    function toggleReader() {
      if (reading) dismiss();
      else showRecord(active);
    }

    function updateDisclosure() {
      const sleeve = sleeves.get(active).node;
      for (const target of [sleeve, title, openButton]) {
        target.setAttribute("aria-expanded", String(reading));
        target.setAttribute("aria-controls", reader.id);
      }
      sleeve.setAttribute("aria-label", active.catNo + " · " + typeLabel(active) +
        tr((reading ? "，收起《" : "，查看《") + active.fullTitle + "》详情",
          (reading ? ", close details for " : ", view details for ") + active.title));
    }

    const glide = "cubic-bezier(.22,.75,.22,1)";
    function cancelMotion(node) {
      node.getAnimations?.().filter(a => a.id === "unfold").forEach(a => a.cancel());
    }

    function glideFrom(node, a, b, duration) {
      if (!node.animate || !a.width || !b.width) return;
      const x = a.left - b.left + (a.width - b.width) / 2;
      const y = a.top - b.top + (a.height - b.height) / 2;
      // The cover may have scrolled a long way off the top on mobile.
      const fromEdge = a.bottom < main.getBoundingClientRect().top;
      const scale = node === track || (node === title && Math.abs(a.height / b.height - 1) < .3)
        ? a.width / b.width : 1;
      const scaleX = node === indexBar ? a.width / b.width : scale;
      const transform = "translate(" + x + "px," + (fromEdge ? -70 : y) +
        "px) scale(" + scaleX + "," + scale + ")";
      node.animate([{ transform, opacity: fromEdge ? 0 : 1 }, { transform: "none", opacity: 1 }],
        { id: "unfold", duration, easing: glide });
    }

    function reveal(node, x, y, duration, delay = 0) {
      if (reduced.matches || !node.animate) return;
      node.getAnimations().filter(a => a.id === "reveal").forEach(a => a.cancel());
      node.animate([
        { opacity: 0, transform: "translate(" + x + "px," + y + "px)" },
        { opacity: 1, transform: "none" }
      ], { id: "reveal", duration, delay, easing: glide, fill: "backwards" });
    }

    // Move the actual rack, caption and transport. Capture their live geometry
    // first so Escape or another tap mid-flight can reverse from the last frame.
    const moving = [track, title, meta, browser.querySelector(".caption-links"),
      previous, next, indexBar, byId("crate-count")];
    function setReading(open, animate) {
      if (open === reading) return;
      const motion = animate && !reduced.matches && track.animate;
      const before = motion && moving.map(node => node.getBoundingClientRect());
      const oldBox = reader.getBoundingClientRect();
      const oldOpacity = reader.hidden ? 0 : Number(getComputedStyle(reader).opacity);
      const sideSleeves = motion ? [...track.querySelectorAll(".record-sleeve:not(.selected, [hidden])")] : [];
      const fading = sideSleeves.map(node => {
        const style = getComputedStyle(node);
        return { opacity: style.opacity, translate: style.translate };
      });
      for (const node of [...moving, reader, ...sideSleeves]) cancelMotion(node);
      reading = open;
      main.scrollTop = 0;
      browser.classList.toggle("reading", open);
      actions.inert = open;
      more.inert = !open;
      reader.inert = !open;
      reader.hidden = false;
      updateDisclosure();
      function clearReader() {
        if (reading) return;
        reader.hidden = true;
        reader.replaceChildren();
        more.replaceChildren();
      }
      if (!motion) {
        clearReader();
        return;
      }
      const duration = open ? 490 : 415;
      const timing = { id: "unfold", duration, easing: glide };
      const after = moving.map(node => node.getBoundingClientRect());
      const nextBox = reader.getBoundingClientRect();
      moving.forEach((node, i) => glideFrom(node, before[i], after[i], duration));
      sideSleeves.forEach((node, i) => {
        const tucked = { translate: "calc(var(--side) * -22%) 0", opacity: 0 };
        const start = !open && +fading[i].opacity === 0 ? tucked : fading[i];
        node.animate([start, open ? tucked : { translate: "0 0", opacity: "var(--alpha)" }],
          { ...timing, duration: open ? 245 : 360, delay: open ? 0 : 55, fill: "backwards" });
      });
      const rest = { opacity: 1, transform: "none" };
      const away = { opacity: 0, transform: stacked.matches ? "translateY(38px)" : "translateX(58px)" };
      const offset = oldBox.top - nextBox.top;
      const start = { opacity: oldOpacity, transform: "translate(" + (oldBox.left - nextBox.left) + "px," + offset + "px)" };
      if (stacked.matches && !open) away.transform = "translateY(" + (offset + 32) + "px)";
      const panel = reader.animate(open ? [oldOpacity ? start : away, rest] : [start, away], {
        ...timing, duration: open ? 400 : 175, delay: open && !oldOpacity ? 90 : 0, fill: "backwards"
      });
      if (!open) panel.onfinish = clearReader;
      if (open && stacked.matches) reveal(fold, 10, 0, 220, 120);
    }

    function fillReader(release, song, direction = 0) {
      const multi = release.songs.length > 1;
      reader.className = multi ? "has-tracks" : "single-track";
      const header = el("div", "reader-bar");
      const fromSearch = history.state?.fromSearch;
      const back = button(tr("搜索结果", "Search results"), "plain-action", () => dismiss(), "back");
      const close = iconButton(tr("收起详情", "Close details"), "cross", () => dismiss(true));
      close.title = tr("收起详情（Esc）", "Close details (Esc)");
      const chapter = el("span", "catalog-id", release.catNo + "   /   " + chapterTitle(release));
      header.append(fromSearch ? back : chapter, close);

      const article = el("article", "record-layout");
      const published = el("div", "published");
      const note = tr(release.description, release.descriptionEn);
      published.append(el("h2", "", note ? tr("创作手记", "Liner notes") : tr("唱片信息", "Release info")),
        el("span", "", release.released.replaceAll("-", ".")));
      article.append(published);
      if (note) article.append(el("p", "liner-notes", note));
      const links = el("div", "album-outlets");
      outlets(links, release, null, !multi);
      const services = el("section", "listen-section");
      services.append(el("h3", "", multi ? tr("整张收听", "Full release") : tr("收听平台", "Listen on")), links);
      article.append(services);
      if (multi) {
        const section = el("section", "song-section");
        const heading = el("h3", "", tr("收录曲目", "Tracks"));
        heading.append(el("span", "", pad(release.songs.length)));
        section.append(heading, songList(release, song));
        article.append(section);
      } else if (release.songs[0].youtubeId) {
        article.append(video(release.songs[0]));
      }
      const permalink = internalLink(tr("作品页", "Release page"), pageUrl(release.url), "plain-action");
      permalink.append(icon("link"));
      more.replaceChildren(copyButton(release), permalink);
      const scroll = el("div", "panel-scroll");
      scroll.tabIndex = -1;
      scroll.append(article);
      const hadFocus = reader.contains(document.activeElement);
      reader.replaceChildren(header, scroll);
      if (hadFocus) focusReading();
      if (direction) {
        if (stacked.matches) main.scrollTo({ top: 0, behavior: reduced.matches ? "instant" : "smooth" });
        reveal(article, direction * 26, 0, 280);
      }
      document.title = tr(release.fullTitle, release.title) + " · " + catalog.artistName;
    }

    function focusReading() {
      const target = stacked.matches ? reader : reader.querySelector(".panel-scroll");
      target.focus({ preventScroll: true });
    }

    function renderBio() {
      toolbar(tr("唱片箱", "Record crate"));
      const scroll = el("div", "panel-scroll");
      const article = el("article", "artist-story");
      const banner = artwork("/assets/optimized/background-2026-1600.webp", 1600, "story-banner");
      const h2 = el("h2", "", catalog.artistName);
      h2.id = "dialog-title";
      const links = el("div", "album-outlets");
      outlets(links, null, null, true);
      const cards = el("div", "story-chapters");
      for (const ch of chapters.filter(c => c.id !== "all")) {
        const selection = releases.filter(r => r.chapterId === ch.id);
        if (!selection.length) continue;
        const row = button("", "story-chapter", () => {
          setChapter(ch.id);
          dismiss(true);
        });
        const count = selection.reduce((n, r) => n + r.songs.length, 0);
        row.append(
          el("span", "catalog-id", ch.num + " / " + selection.length + tr(" 张发行 · ", " releases · ") + trackCount(count)),
          el("strong", "", tr(ch.title, ch.titleEn)), el("span", "chapter-quote", tr(ch.quote, ch.quoteEn)), icon("next")
        );
        cards.append(row);
      }
      article.append(banner, h2, el("p", "liner-notes", tr(chapters.find(ch => ch.id === "all")?.essay, catalog.bioEn)),
        links, el("h3", "", tr("创作章节", "Chapters")), cards);
      scroll.append(article);
      dialog.append(scroll);
    }

    function renderSearch() {
      const header = el("div", "search-head");
      const label = el("label", "sr-only", tr("搜索作品和曲目", "Search releases and tracks"));
      label.id = "dialog-title";
      label.htmlFor = "catalog-query";
      const input = el("input");
      input.id = label.htmlFor;
      input.type = "search";
      input.placeholder = tr("搜索曲目、专辑、曲风或语种", "Search titles, genres or languages");
      input.autocomplete = "off";
      input.value = finderState.query;
      input.setAttribute("role", "combobox");
      input.setAttribute("aria-expanded", "true");
      input.setAttribute("aria-autocomplete", "list");
      input.setAttribute("aria-controls", "search-results");
      header.append(icon("search"), label, input, iconButton(tr("关闭搜索", "Close search"), "cross", () => dismiss(true)));
      const filterBar = el("div", "search-filters");
      const count = el("p", "result-count");
      count.setAttribute("role", "status");
      const list = el("div", "search-list");
      list.id = "search-results";
      list.setAttribute("role", "listbox");
      list.setAttribute("aria-label", tr("搜索结果", "Search results"));
      const filters = [
        ["all", tr("全部", "All")], ["multi", tr("多曲目", "Multi-track")], ["mv", "MV"],
        ...available.filter(ch => ch.id !== "all").map(ch => [ch.id, chapterName(ch)])
      ];
      for (const [id, name] of filters) {
        const chip = button(name, "search-filter", () => {
          finderState.filter = id;
          refresh();
          input.focus();
        });
        filterBar.append(chip);
      }
      dialog.append(header, filterBar, count, list);

      let matches;
      function select(index, scroll) {
        index = Math.max(0, Math.min(index, matches.length - 1));
        list.children[finderState.index]?.setAttribute("aria-selected", "false");
        finderState.index = index;
        const row = list.children[index];
        if (!row) return;
        input.setAttribute("aria-activedescendant", row.id);
        row.setAttribute("aria-selected", "true");
        if (scroll) row.scrollIntoView({ block: "nearest" });
      }

      function choose() {
        const match = matches[finderState.index];
        if (!match) return;
        finderState.scroll = list.scrollTop;
        showRecord(match.release, match.song);
      }

      const byLanguage = new Map([
        ["zh-Hans", "mandarin chinese 中文 中文版 普通话 国语 华语"],
        ["en", "english 英语 英文 英文版"],
        ["ja", "japanese 日语 日文 日语版"],
        ["zxx", "instrumental instrumentals 纯音乐 器乐"]
      ].flatMap(([code, names]) => names.split(" ").map(name => [name, code])));

      function refresh(preserve = false) {
        const { filter, query } = finderState;
        [...filterBar.children].forEach((btn, i) =>
          btn.setAttribute("aria-pressed", String(filters[i][0] === filter)));
        const normalized = query.trim().toLowerCase();
        const words = normalized.split(/\s+/);
        matches = entries.filter(({ release, song }) => {
          if (filter === "mv" && !song.youtubeId) return false;
          if (filter === "multi" && release.songs.length === 1) return false;
          if (!["all", "multi", "mv", release.chapterId].includes(filter)) return false;
          const text = [song.fullTitle, release.fullTitle, release.catNo, release.genre,
            release.released, release.chapterTitle, release.chapterTitleEn, song.description,
            release.description, song.titleEn, song.descriptionEn, release.descriptionEn,
            ...Object.values(catalog.languages[song.language]), song.language === "zh-Hans" ? "Chinese 中文 国语" : ""
          ].join(" ").toLowerCase();
          return words.every(word => byLanguage.has(word) ?
            song.language === byLanguage.get(word) : text.includes(word));
        });
        if (normalized) {
          const rank = ({ song }) => {
            if ([song.title, song.titleZh, song.fullTitle].some(name => name?.toLowerCase() === normalized)) return 0;
            return song.fullTitle.toLowerCase().includes(normalized) ? 1 : 2;
          };
          matches.sort((a, b) => rank(a) - rank(b));
        }
        count.textContent = tr(matches.length + " 首曲目", trackCount(matches.length));
        list.replaceChildren();
        input.removeAttribute("aria-activedescendant");
        matches.forEach(({ release, song }, index) => {
          const row = el("div", "search-result");
          row.setAttribute("role", "option");
          row.setAttribute("aria-selected", "false");
          row.id = "match-" + index;
          const copy = el("div");
          const context = release.songs.length > 1 ? release.title : chapterTitle(release) + " · " + release.genre;
          const detail = el("small", "", context + " · ");
          detail.append(el("span", "audio-language", audioLanguage(song)));
          copy.append(el("strong", "", trackName(song)), detail);
          row.append(artwork(release.cover160, 48, ""), copy);
          if (song.youtubeId) row.append(el("span", "catalog-id", "MV"));
          row.append(icon("next"));
          row.addEventListener("pointermove", e => {
            if (e.pointerType === "mouse" && (e.movementX || e.movementY)) select(index);
          });
          row.addEventListener("click", () => { select(index); choose(); });
          list.append(row);
        });
        if (matches.length) select(preserve ? finderState.index : 0);
        else count.textContent = tr("没有找到匹配的曲目，试试其他关键词或章节。", "No matches. Try another keyword or chapter.");
        if (!preserve) finderState.scroll = 0;
        list.scrollTop = finderState.scroll;
      }

      input.addEventListener("input", () => {
        finderState.query = input.value;
        refresh();
      });
      input.addEventListener("keydown", e => {
        if (e.isComposing) return;
        if (e.key === "Escape") {
          e.preventDefault();
          dismiss();
          return;
        }
        if (!matches.length) return;
        if (e.key === "Enter") {
          e.preventDefault();
          choose();
        } else if (["ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          select(finderState.index + (e.key === "ArrowUp" ? -1 : 1), true);
        }
      });
      refresh(true);
    }

    // The browser Back action follows search → record → search, including the
    // selected song. A direct link closes onto that same sleeve in the crate.
    function renderView() {
      // Earlier history entries can predate a language change in the same crate.
      if (location.pathname !== baseUrl.pathname) {
        history.replaceState(history.state, "", baseUrl.pathname + location.search + location.hash);
      }
      languageSwitch.href = tr("/en/", "/") + location.search + location.hash;
      const params = new URLSearchParams(location.search);
      const hash = location.hash.slice(1);
      const match = hash.match(/^(?:crate|cosmos|release)[:=]([^/]+)(?:\/(.+))?$/);
      const slug = match?.[1] || params.get("release") || params.get("track");
      const release = releases.find(r => r.slug === slug);
      const live = Boolean(route);
      route = location.href;
      document.title = homeTitle();
      const search = ["catalog", "track-index"].includes(hash);
      if (!release && (search || ["bio", "manifesto", "listen"].includes(hash))) {
        dialog.replaceChildren();
        dialog.className = search ? "search-panel" : "bio-panel";
        if (search) renderSearch();
        else renderBio();
        if (!dialog.open) dialog.showModal();
        const focus = dialog.querySelector("input") || byId("dialog-title");
        if (!search) focus.tabIndex = -1;
        focus.focus({ preventScroll: true });
        if (search) focus.select();
        return;
      }
      const wasModal = dialog.open;
      if (wasModal) {
        dialog.close();
        dialog.replaceChildren();
      }
      if (release) {
        if (!reading) readerFocus = returnFocus;
        const song = release.songs.find(song => song.slug === match?.[2]);
        const same = reading && active === release;
        if (active !== release) {
          syncingRoute = true;
          if (!records.includes(release)) setChapter("all", release);
          else jump(records.indexOf(release));
          syncingRoute = false;
        } else if (frame) {
          move(Math.round(position));
        }
        if (same && wasModal && !history.state?.fromSearch) {
          document.title = tr(release.fullTitle, release.title) + " · " + catalog.artistName;
          returnFocus?.focus({ preventScroll: true });
          return;
        }
        fillReader(release, song, reading && !same ? 1 : 0);
        setReading(true, live);
        focusReading();
        reader.querySelector(".song-row.expanded")?.scrollIntoView({ block: "nearest", behavior: "instant" });
      } else if (reading || wasModal) {
        const target = reading ? readerFocus : returnFocus;
        setReading(false, live);
        const restore = target?.isConnected && target !== document.body &&
          !target.closest(".record-sleeve") ? target : openButton;
        restore.focus({ preventScroll: true });
      }
    }

    dialog.addEventListener("cancel", e => {
      e.preventDefault();
      dismiss();
    });
    dialog.addEventListener("click", e => {
      if (e.target !== dialog || !dialog.classList.contains("search-panel")) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        dismiss();
      }
    });
    window.addEventListener("popstate", renderView);
    window.addEventListener("hashchange", () => { if (route !== location.href) renderView(); });
    window.addEventListener("keydown", e => {
      if (e.defaultPrevented || e.isComposing) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!dialog.open) openView("catalog");
        else if (dialog.classList.contains("search-panel")) dismiss();
        return;
      }
      if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return;
      if (reading && e.key === "Escape") {
        e.preventDefault();
        dismiss();
        return;
      }
      if (e.target.matches("input, textarea, select")) return;
      if (reading && !["ArrowLeft", "ArrowRight", "/"].includes(e.key)) return;
      if (e.key === "/") {
        e.preventDefault();
        openView("catalog");
      } else if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        step(["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1);
      } else if (["Home", "End"].includes(e.key)) {
        e.preventDefault();
        seek(e.key === "Home" ? 0 : records.length - 1);
      } else if (e.key === "Enter" && !e.target.closest("a,button")) {
        showRecord(active);
      }
    });

    let preferEnglish = false;
    try { preferEnglish = localStorage.getItem("mrc-language") === "en"; } catch { /* Use the URL. */ }
    if (!english && location.pathname === "/" && !location.hash && preferEnglish) setLanguage(true);
    else labelBrowser();
    browser.hidden = false;
    document.body.classList.add("crate-open");
    setChapter("all");
    renderView();
    return true;
  }

  function initFooter() {
    const year = byId("footer-year");
    if (year) {
      year.textContent = String(new Date().getFullYear());
    }
  }

  initFooter();

  if (page === "home") {
    renderHome();
    if (!initRecordCrate()) initHomeInteractions();
  }

  if (page === "song") {
    renderSong();
  }

  if (page === "single") {
    renderSingle();
  }
})();
