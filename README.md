# medium rare code static site

Static music portfolio for medium rare code. The site has a mobile-friendly home page and platform-neutral release links.
The Chinese site lives at `/` and the English site at `/en/`. Both use the original release and song titles.

## Files

- `index.html` is the Chinese home page and the template for the generated English home page at `en/index.html`.
- `album/kitten-rain/` is the generated share page for a release.
- `single/kitten-rain/kitten-rain/` is the generated share page for a specific song.
- `song.html?track=kitten-rain` and `single.html?release=kitten-rain&song=kitten-rain` are legacy JS shells.
- `site-data.js` contains artist links, release metadata, and per-platform URLs.
- `app.js` runs the record browser, language switch, search, sharing, platform analytics and legacy query-string shells.
- `scripts/english.mjs` contains the English biography and liner notes.
- `scripts/generate-og-pages.mjs` generates static pages for both languages with Open Graph metadata and alternate language links.
- `scripts/check-site.mjs` validates canonical pages, sitemap entries, structured data, redirects, images, and internal links.
- `scripts/check-crate.mjs` checks both languages, the record browser and inline details in Chrome.
- `scripts/seo-state.json` records the content hash and last significant modification date for each canonical page. Keep it in Git so unchanged rebuilds preserve sitemap dates.
- `artist.json` is a generated JSON-LD artist and complete music catalog, sharing the entity IDs and facts embedded in the public HTML.
- `llms.txt` and `llms-full.txt` are generated reference indexes and text catalogs for tools that use them. These do not guarantee crawling, search inclusion, model training, or rankings.
- `styles.css` contains the visual system.
- `assets/medium-rare-code-background-2026.jpg` is the current local banner image.
- `assets/medium-rare-code-logo-2026.png`, `assets/favicon-48-2026.png`, and `assets/apple-touch-icon-2026.png` provide the current navigation, browser-tab, and saved-shortcut branding.
- `assets/covers/` contains crawled 1000x1000 release artwork from Apple Music artwork URLs.
- `assets/og/` contains generated 1200x630 Open Graph images for large share cards.
- `assets/logos/` contains local SVG platform logos used in platform buttons.

## Record browser

The home page progressively enhances the static archive using the embedded catalog.
Use the arrow keys, mouse wheel, horizontal swipe or position slider to browse.
Records run from newest to oldest by release date, within each filter.
The album filter includes EPs. Singles with several recordings remain in Singles.
Navigation stops at either end. Home and End move directly to the newest and
oldest records in the current selection.
Selecting the cover, title or details button unfolds the liner notes alongside
the same record. On narrow screens the notes scroll below the cover. The
transport stays available while reading. Select the cover or title again to
fold the notes away. Search opens with `⌘K`, `Ctrl+K` or `/`. Escape and
browser Back return to the previous view.

The routes `#crate`, `#catalog` and `#bio` open the browser, search and artist page.
`#crate:release-slug/song-slug` selects a specific recording in a release.
Switching between EN and 中文 keeps the current record, release filter and open track.
The browser remembers the preference. Share links use the current page language.
Search accepts recording languages in either language, including `日语` and `Japanese`.

After `npm run build`, run `npm run check:crate` with Chrome installed or
set `CHROME_PATH` to a local Chromium executable. The check serves build
artifacts directly to the browser, blocks external requests and compares
platform destinations to the catalog. It also checks cover movement, interrupted
transitions, layout, keyboard and touch interaction, history, the static fallback and axe accessibility
rules. Streaming availability and playback on third-party sites are outside
this check.

## Add or edit a release

Update the `tracks` array in `site-data.js`.

Each release needs a stable `slug`. The platform-neutral URL is:

```text
album/your-slug/
```

Each song gets a generated single URL based on its release slug and song title:

```text
single/your-slug/generated-song-slug/
```

When the site is deployed, that becomes a shareable link like:

```text
https://your-domain.example/album/your-slug/
https://your-domain.example/single/your-slug/generated-song-slug/
```

Set `cover` to a local image path such as `assets/covers/kitten-rain.jpg`.
Keep `title` as the English release title for search links, set `titleZh` only when the release or album itself has a Chinese title, and use `trackNamesZh` for song titles.
Set `description` from the NetEase album description when it is available and relevant.
Set `neteaseUrl` to the exact NetEase song or album page when available.
Set `youtubeIds` with one YouTube video ID per song to show an embedded MV on its single page.
Add one `trackLanguages` entry per recording, in track order. The catalog uses
`zh-Hans` for Mandarin, `en` for English, `ja` for Japanese, `zxx` for instrumental
music and `und` for unconfirmed languages. Check the artist's release information
or the platform's track language field, such as QQ Music's 歌曲语种.
The recording label and `MusicRecording.inLanguage` follow this field in both locales.
Page `hreflang` links refer to the written language of the page.

For alternate recordings, set `trackVersions` and `trackDescriptions` per song.
Add translations to `notes` by release slug and `songNotes` by song slug in
`scripts/english.mjs`. Rebuild and keep the generated `en/` pages in Git.

After editing `site-data.js`, regenerate the static Open Graph pages:

```sh
npm run build
```

The build:

- refreshes `assets/og/` so release and single share cards use 1200x630 images;
- generates responsive 160px, 480px, and 800px cover images;
- prerenders the home page, release pages, and multi-track song pages with complete HTML;
- emits linked WebSite, WebPage, artist, album, recording, and breadcrumb entities, with the correct EP release type;
- adds visible breadcrumbs, descriptive title links, genre-related releases, and sibling-song links;
- updates `robots.txt`, `sitemap.xml`, `_redirects`, and canonical metadata;
- updates sitemap modification dates only when page content changes;
- validates all public pages, metadata uniqueness, semantic entity references, sitemap dates, and reachability from the home page.

Canonical pages do not load `site-data.js`; their complete content and platform URLs
are in HTML. Their `data-prerendered="true"` flag tells `app.js` to attach behavior
without replacing the DOM. The navigation uses an 80px WebP logo instead of the
full-size branding PNG. Cover preloads and visible images use matching responsive
image candidates to avoid duplicate image requests.

Generated release and song pages use root-relative URLs for links, scripts,
styles, images, and responsive image preloads. They do not depend on `<base>`:
some crawlers were requesting URLs such as `/album/pull-to-refresh/styles.css`.
Narrow permanent redirects recover those historical asset paths and the commonly
requested `/sitemap_index.xml` alias. Unknown pages and sensitive-file probes
continue to return 404.

Single-track releases use their `/album/release-slug/` page as the only canonical
page. Their former `/single/release-slug/song-slug/` URLs permanently redirect
to the release page. Multi-track releases keep one canonical song page per
track.

## Search indexing

The canonical page set is listed in `sitemap.xml`, and `robots.txt` advertises
that sitemap. Submit this URL after verifying the domain in Google Search
Console:

```text
https://mediumrarecode.com/sitemap.xml
```

The search and AI crawler groups are explicitly allowed in `robots.txt`, including
OAI-SearchBot, GPTBot, Googlebot, Google-Extended, and Anthropic's crawler tokens.
Allowing them makes content eligible for access; it does not establish that a
request is authentic, that an entire catalog was fetched, or that any content was
selected for training. Free-plan Cloudflare AI Crawl Control identifies crawler
names by User-Agent, which can be spoofed. Review edge HTTP responses and paths
in AI Crawl Control rather than inferring crawler traffic from Zaraz pageviews.

The top-level `404.html` prevents Cloudflare Pages from serving the home page
with a successful status for unknown URLs. Legacy query-string shells remain
available for old links, but use `noindex,follow` and redirect visitors to the
matching canonical static page.

`_headers` excludes the production `mediumrarecode.pages.dev` alias and versioned
preview hosts from indexing, while leaving the custom domain indexable. Keep
`www.mediumrarecode.com` permanently redirected to `https://mediumrarecode.com`
at Cloudflare's zone rules layer, preserving the path and query string. Domain
redirects cannot be configured in Pages' `_redirects` file.

Production uses the Cloudflare Pages project `mediumrarecode` in the
`mediumrarecode@gmail.com` account. It automatically deploys GitHub's `main`
branch, with no remote build command: run `npm run build` locally and commit the
generated HTML, images, sitemap, and SEO state together before pushing. The CLI's
default Cloudflare login may belong to another project; do not deploy to that
account. Roll back a publication through the Pages deployment history or revert
its Git commit and push again.

## Local preview

Use a static HTTP server so root-relative links behave as they do in production:

```sh
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Cloudflare clickthrough analytics

Platform buttons emit a Cloudflare Zaraz custom event named
`platform_clickthrough` for the conversion funnel. Each click also emits a
dashboard-friendly platform event such as `platform_clickthrough_spotify` or
`platform_clickthrough_apple-music`, because Cloudflare custom dashboards do
not expose nested Track Data properties as readable grouping dimensions. No
visitor identifier, full destination URL, or other personal data is added by
the site. Event properties are:

- `platform` and `platform_name`
- `link_scope` (`artist`, `release`, or `song`)
- `page_type`
- `release_slug` and `release_title` when relevant
- `song_slug` and `song_title` when relevant
- `destination_host`
- `platform_position`

The tracking call is a no-op when Zaraz is unavailable, so local development
and non-Cloudflare previews continue to work normally.

To activate collection for the proxied production domain:

1. In the Cloudflare dashboard, open the `mediumrarecode.com` zone and go to
   Zaraz.
2. Add and enable at least one Zaraz tool. Zaraz only injects its Web API when
   an enabled tool exists. A no-op Custom HTML tool is enough when Cloudflare
   Monitoring is the only analytics destination.
3. In Zaraz Settings, leave Auto-inject script and Automatic Pageview Tracking
   enabled.
4. Enable Advanced Monitoring so sessions and funnels are available.
5. In Zaraz Monitoring, build a funnel from `Pageview` to
   `platform_clickthrough`. This session funnel is the clickthrough conversion
   rate; dividing raw event counts can overstate conversion when one visitor
   opens more than one platform.
6. In a custom Cloudflare dashboard, group Track by event name and filter Track
   to values beginning with `platform_clickthrough_` to show clicks by platform.

Use the event properties to break the result down by platform, release, song,
or link scope. The Cloudflare free allowance includes 1,000,000 Zaraz events
per account each month.
