# Rosa Chen Liang

A portfolio is a room you walk through. This one belongs to Rosa Chen Liang: a name at the top, a landing picture, projects, illustrations, a short about, and a way to write. The address is [rosachenliang.com](https://rosachenliang.com).

The first visit in a browser tab opens on a pink curtain. Roses grow, the curtain lifts, and petals linger for a moment before the landing is there. Refresh the tab and the landing is already waiting. The curtain has done its job for that visit. Someone who prefers reduced motion never sees it.

Home, Projects, Illustration, and About sit in a row of pills under the name. On the landing the name is large. On every other page it shrinks, so the work can take the width. Home is one picture and one sentence. Projects is a list, and each project is a sequence of pictures with a title and a line under it. You can play that sequence, fill the screen, or open a picture and look closer. Illustration is a gallery: a piece can hold several pictures, and you move through them without leaving the page. About is a portrait, a few paragraphs, and an email. The footer carries whatever links were saved: Instagram, LinkedIn, YouTube, Linktree.

The sentences and pictures live as published rows in Supabase. This repository only reads them. An empty list says “New work soon.” A picture that is still processing does not appear. Drafts do not appear. The public page only meets work that has a published date and a finished image.

The pages are cached. A save in the editor asks this site to drop the matching cache, and the next visit reads the new row. That request has to carry a shared secret. A body full of junk tags is refused. The check for that lives in `npm test`, including a few hundred rounds of hostile input. The seed is the commit, so a failure can be run again.

Petrona and Yeseva One ship with the app, so a production build never waits on Google Fonts.

## Found by search engines and AI assistants

Every public page sends a title, a description, a canonical address, an Open Graph and Twitter preview, and JSON-LD structured data. The rules for all of it live in `lib/seo.ts`; the name, address, and one-line role ("Artist and illustrator") live in `lib/site.ts`.

- **Description.** The site description saved in the editor wins. Without one, a written fallback names Rosa, the role, and what is on the site. About uses the first About paragraph. Projects and Illustration list the published titles. A project page uses its subheading.
- **Structured data.** Every page carries a `Person` (name, role, portrait, email, and the saved social links as `sameAs`) and a `WebSite`. Home is a `WebPage` about Rosa and nothing else, because it shows only a picture and a sentence. About is a `ProfilePage`, Projects a `CollectionPage` with an `ItemList`, each project a `CreativeWork` with its pictures and captions, and Illustration an `ImageGallery` of `VisualArtwork`. The other pages also have a `BreadcrumbList`. Structured data only describes what the page shows.
- **Alt text.** A picture without saved alt text falls back to its caption, then to the title of the work. Image credits and the hidden page headings use the saved site name.
- **`/robots.txt`** lets search engines and AI crawlers (GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended, CCBot, and others) read every public page. Only `/api/` is closed. The pictures are served from Supabase Storage, so this file does not decide who may fetch the image files.
- **`/sitemap.xml`** lists every page with the pictures on it, for Google Images and Bing.
- **`/llms.txt`** is a plain-text summary for AI assistants: who Rosa is, every page, every project and illustration, the About text, and how to get in touch.

All of it reads the same published rows as the pages, so a save in the editor updates the tags, the structured data, the sitemap, and `/llms.txt` together.

Optional verification for Google Search Console and Bing Webmaster Tools: set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` in the Vercel project, then submit `https://rosachenliang.com/sitemap.xml` in both.

The words do the most work. A full site description, a few About paragraphs that say what Rosa makes and for whom, a subheading on every project, and alt text on every picture are what search engines and AI assistants quote.

### Choices made on purpose

- **AI crawlers are allowed.** Training crawlers were blocked once (#18). They are allowed now so assistants can know and cite Rosa. To block training again while keeping AI search, add a `disallow: "/"` rule in `app/robots.ts` for `GPTBot`, `ClaudeBot`, `CCBot`, `Google-Extended`, and `Applebot-Extended`, and leave `OAI-SearchBot`, `Claude-SearchBot`, and `PerplexityBot` allowed.
- **The site looks the same.** Search and AI work stays out of sight: no question-and-answer sections, no FAQ, no visible dates. Graders such as grademypage may still warn about "content-type schema", "question/answer format", "freshness", and "content depth" on the home page. Those warnings are accepted.
- **`/llms.txt` is cheap insurance.** As far as anyone has said publicly, the big AI search engines do not rank by it. It costs nothing, stays current on its own, and some tools and graders read it.

## Speed

A first visit should feel quick on a phone, so a few things are deliberate:

- **The curtain's opening runs in CSS** from the first paint, while the scripts load. GSAP only lifts it, at the same point in the choreography. Without JavaScript the curtain is hidden.
- **The stylesheet is inlined** in the HTML (`experimental.inlineCss`), so the first paint does not wait on a second request.
- **Only the cutesy look's fonts are preloaded.** The creepy look's fonts load when that look is on.
- **The browser connects to Supabase Storage early** (a `preconnect` hint), so the first picture starts sooner.
- **Full-size files load only when the zoom viewer opens.** The page itself uses the responsive AVIF and WebP sizes.
- **The first picture on each page loads right away**; the rest load as they come near the screen.
- **YouTube and Vimeo stay a poster** until someone presses Play.

Full screen uses the browser's Fullscreen API where there is one. Safari on iPhone has none for ordinary elements, so a reel fills the page with an overlay instead, and a video opens in the phone's own player once its file has loaded (`components/fill-screen.ts`).

## Where things live

- `lib/cms.ts` reads the published rows from Supabase; `lib/storage.ts` builds the address of a stored file.
- `lib/seo.ts` holds titles, descriptions, link previews, and JSON-LD; `lib/site.ts` holds the name, address, and role.
- `components/query-provider.tsx` shows the instant preview of the next page; `lib/page-cache.ts` names each page's cached copy.
- `components/fill-screen.ts` is full screen for the reel and the video player; `components/player-controls.ts` is their fading controls and shared styles.
- `lib/motion.ts` answers whether the visitor asked for less motion.

## Run it locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and fill in the Supabase URL, the publishable key, and `REVALIDATE_SECRET`. The same secret belongs on the editor. Without a Supabase URL, local development falls back to stand-in drawings. A production build refuses to start without the URL and the key, and it needs at least one published project: with Cache Components on, `generateStaticParams` in `app/projects/[slug]` must return a result.

What changed, why, and what is still open is in [`CHANGELOG.md`](CHANGELOG.md).

## What runs before a merge

GitHub Actions, on pull requests and on `main`:

- `npm run lint`
- `npm test`, which checks the revalidate body and then fuzzes it, and checks the JSON-LD escaping and description clipping
- `npm run build`
- React Doctor, which fails when a change adds a new error

The build reads `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `REVALIDATE_SECRET` from repository Actions secrets. Add them under Settings, Secrets and variables, Actions, Repository secrets.

Vercel deploys `main` on its own and needs the same three values in the project settings. The editor that writes the rows lives in a separate repository.
