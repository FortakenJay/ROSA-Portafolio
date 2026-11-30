# Changelog

What changed on the public site, why, and what is still open. Newest first.

## Still open

- **Words in the editor.** The site description is empty, so pages fall back to a written description. A real description, a few About paragraphs about what Rosa makes and for whom, a subheading on every project, and alt text on every picture would do more for search and AI answers than any code here.
- **Search Console and Bing Webmaster Tools.** Verify the site (`GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` in Vercel) and submit `https://rosachenliang.com/sitemap.xml` in both. Bing also feeds ChatGPT and Copilot search.
- **Picture caching.** Pictures come from Supabase Storage with whatever cache lifetime the editor set on upload; the default is one hour. If a stored file never changes under the same path, uploading with a one-year `cacheControl` lets returning visitors skip re-downloading. That change belongs in the editor repository.
- **The curtain.** It still takes about two seconds on each new tab. That is the design, not a loading problem.
- **Framework JavaScript.** Lighthouse reports about 28 KB unused and 13 KB of old-browser polyfills, all inside Next.js's own bundle. The app cannot trim them.

## 2026-11-30: refactor, no visible change

Dead code and repeated logic, found with knip (unused files, exports, dependencies) and jscpd (copy-paste), then reviewed from four angles (reuse, simplification, efficiency, and whether each fix sits at the right depth) before the second pass.

- Full screen lives in one place. `components/fill-screen.ts` has `useFillScreen`, which covers the browser's Fullscreen API, the iPhone's own video player, and the page-filling overlay for the reel and the video player alike. Both used to carry their own copy.
- `components/player-controls.ts` holds the controls that fade while something plays, and the control styles the reel, the video, and the embed share.
- `lib/cms.ts` has one way to fail a query, one query for published lists, one shape for video and embed rows, and one reader for joined rows.
- The Supabase Storage address (`lib/storage.ts`), the reduced-motion check (`lib/motion.ts`), and path normalization (`lib/page-cache.ts`) each exist once instead of two to six times.
- The project page draws its pictures with one `ShotFigure`. The plain text link is `TextLink`. Listing descriptions and the "by Rosa Chen Liang, artist and illustrator" byline each have one helper. Two identical full-screen CSS blocks are one rule.
- Removed: a pass-through wrapper and two exports nothing outside their file used.

Result: duplicated blocks went from 22 (3.0% of the code) to 11 (1.2%; the rest are SVG drawing paths and import lists), 106 fewer lines across 25 files, and knip reports nothing but `@tailwindcss/turbopack`, which `next.config.ts` loads by name. Checked: lint, tests, and the production build pass; the SEO output, full screen on iPhone and Android, in-app links, the zoom viewer, the curtain, fonts, and back and forward behave as before; and full-page screenshots of every page in both looks are pixel-identical before and after.

## 2026-11-30: links inside a page navigate in-app, and swiping back no longer leaves a skeleton

On an iPhone, opening a project and swiping back left the Projects page stuck on a grey skeleton until a refresh (reproduced in a screen recording).

Root cause, which predates this work: a tap shows an instant preview of the next page (its cached copy or a skeleton). The preview listener ran in the capture phase on `document`, before React, and the preview replaced the page content right away. That removed the tapped link before Next.js's `<Link>` saw the tap, so Next.js never claimed it and the browser followed the link with a full page load. Every link inside a page (project cards, the project Back link) did this; only the header links, which sit outside the preview, navigated in-app.

How that left a skeleton: Safari kept the page it left, frozen in the back-forward cache, with the skeleton still on screen. A swipe back thawed it exactly as it was, and since the address never changed inside it, nothing cleared the preview.

Fixes, both in `components/query-provider.tsx`:

- The preview listener now runs on `window` in the bubble phase, after Next.js has handled the tap, and only shows a preview when Next.js took the tap for an in-app navigation (it prevented the default). Project cards and the Back link now navigate in-app. Opening a project went from about 560 ms (a full page load) to about 350 ms on an emulated phone with throttled 4G and CPU, and more on real networks.
- The preview also clears when the page is left (`pagehide`), when it is restored from the back-forward cache (`pageshow` with `persisted`), and on every back or forward step (`popstate`), for full page loads that still happen, such as a tab older than the latest deploy.

Checked: before, a project tap was a full page load and the restored Projects page stayed on the skeleton; after, every in-page link navigates in-app, the restored page shows the list, and back, forward, and the cached preview behave as before.

## 2026-11-30: Next.js 16.4.0 to 16.4.6

`npm audit` rated Next.js 16.0.0 to 16.4.4 critical. Among the advisories, several touch what this site uses: `use cache` functions (remote code execution with typed arrays, cross-user cache disclosure and poisoning with binary arguments, cache leaks across root params), Cache Components fallback shells, and the image optimizer. 16.4.6 fixes all of them, and `npm audit` now reports none. `next` and `eslint-config-next` are pinned to exactly `16.4.6`. The lockfile was written with npm 11, like the one before it, so it keeps its `libc` entries. Lint, tests, the production build, the SEO output, full screen on iPhone and Android, and the curtain all behave as before.

## 2026-11-30: follow-up to #4, Sourcery's review

Sourcery reviewed #4 seconds after it merged. Real findings fixed:

- The home page's structured data had listed every project although the page shows only a picture and a sentence. It now describes only what the page shows, so the home page no longer loads the projects at all, and a failed projects query cannot take it down. `/llms.txt` describes the home page as it is.
- A project without a subheading reads as an empty string where the row is loaded.
- A second tap on Full screen while the first request is pending is ignored, and the page-filling overlay never opens when full screen succeeded.
- A video or embed in a full-screen reel fills the screen at its own shape, so a portrait video no longer runs off the bottom.
- Hidden headings and image credits use the saved site name instead of a constant.
- The SEO tests write the line separators as escapes and check that clipped descriptions keep their beginning and end on a whole word.

Checked and left alone: the test file did parse (the "line breaks" were U+2028 and U+2029, valid in JavaScript strings), and section pictures were already in the sitemap, because `getProjects` returns every project picture.

## 2026-11-30: #4, search, AI, speed, and full screen on iPhone

### Search and AI

A grader (grademypage, Citable) failed the live site on: no meta description, no `og:description`, no canonical link, no JSON-LD, AI crawlers blocked in `robots.txt`, no `/llms.txt`, and thin home-page text.

- Every page sends a title that names Rosa, a description, a canonical address, and a full Open Graph and Twitter preview with a share image.
- JSON-LD on every page (see the README for the types). It is escaped so text from the editor cannot close the script tag.
- `robots.txt` allows AI crawlers, reversing #18 on purpose (see the README for how to block training again).
- `/llms.txt`, an image-aware sitemap, alt text fallbacks, and hidden headings that name Rosa.
- Static pages put their meta tags in `<head>` for every user agent, AI crawlers included. No streaming-metadata workaround was needed.

### Speed

Measured on a local production build with sample data, an emulated phone, a throttled 4G connection, and a 4× slower CPU.

| Fresh load | Before | After |
|---|---|---|
| First visit in a new tab, page visible | about 3.2 s | about 2.45 s |
| Largest picture painted | about 0.6 s | about 0.42 s |
| First paint (Lighthouse, applied throttling) | about 1.6 s | about 0.9 s |
| Font files | 6 (155 KB) | 3 (85 KB) |
| Full-size pictures fetched before any viewer opens | one per zoomable picture | none |

- The zoom viewer kept every picture's full-size file in the page, so project pages downloaded each one on arrival. It now loads when the viewer opens.
- The curtain's opening plays in CSS from the first paint instead of waiting for the scripts. GSAP lifts it at the same moment in the choreography.
- The stylesheet is inlined, the creepy look's fonts are no longer preloaded, the browser connects to Supabase Storage early, the first picture on Projects and Illustration loads eagerly, and blurred placeholders are drawn once.
- Without JavaScript the curtain no longer covers the page.
- Lighthouse on mobile: performance 88 to 97, accessibility, best practices, and SEO 100.

### Full screen on iPhone

Safari on iPhone has no Fullscreen API for ordinary elements. The reel's fallback overlay was trapped inside its plate, whose scroll animation sets a transform, and the video player had no fallback. Both now hold the plate still (`components/fill-screen.ts`) and fill the screen. A video opens in the phone's own player once its file has loaded.

### Tried and dropped

To keep the site looking exactly as it did, these were built and then removed before merging: an About excerpt and a selected-projects list on the home page, question-and-answer headings with FAQ structured data, and visible "last updated" and "published" dates.
