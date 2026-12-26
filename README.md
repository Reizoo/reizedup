# reizedup

My links page, live at **https://reizedup.cc**.

A static page with a click-to-enter screen, a looping background video, falling snow,
music, a typing status line, an animated Telegram emoji, my local time and a views counter.
No frameworks and no build step: plain HTML, CSS and JS modules on Cloudflare Pages.

## Changing the content

Almost everything is in [`public/js/config.js`](public/js/config.js):

- `socials`: the row of icons under the name
- `links`: the big buttons
- `statusLines` and `typing`: what the status line types and how fast
- `timeZone`: the footer clock
- `musicVolume`

An item with `href` opens a link. An item with `copy` copies the text on click (used for Discord).
Icon names are [Simple Icons](https://simpleicons.org) slugs.

The name, avatar, badge and location are in `public/index.html`.

## Structure

```
public/
  index.html          page markup
  css/
    base.css          colours, reset, page layout
    backdrop.css      background video, vignette, snow canvas, "click to enter" screen
    card.css          glass card, avatar, name, badge, status line, location
    links.css         social icons and the link list
    footer.css        views, clock, mute button, toast
  js/
    main.js           entry point, starts everything
    config.js         content and settings
    links.js          builds icons and links from config, copy-to-clipboard
    enter.js          click-to-enter screen, music, mute button
    typewriter.js     status line
    snow.js           snow animation
    tilt.js           card tilt on mouse move (desktop only)
    footer.js         clock and views counter
    toast.js          "copied" message
  media/              avatar, background video and poster, song, status sticker
  _headers            caching for media
functions/
  _middleware.js      www.reizedup.cc -> reizedup.cc
  api/views.js        views counter: POST /api/views, once a day per browser, stored in KV
wrangler.toml         Pages project and the VIEWS KV binding
```

## Run and deploy

```bash
npx wrangler pages dev public      # local, with the counter
npx wrangler pages deploy public --project-name=reizedup --branch=main
```

Cloudflare tells browsers to keep JS and CSS for 4 hours (a setting of the zone; `_headers` does not override it).
So after changing `public/js/config.js`, raise `?v=` in the import map in `public/index.html`; for a CSS file, add or
raise `?v=` on its link there. Otherwise people who were on the site lately keep seeing the old version.

## Private stats page: /stats

A private app at https://reizedup.cc/stats (the "🔒 stats" link in the footer of the links page; every
stats page has "← Назад" back to the links page). Responses are `noindex` and `no-store`.

- **Sign-in:** "Прислать код" sends a one-time 6-digit code (10 min, single use, 5 wrong tries kill it) and a
  one-tap login link to Yehor's Telegram through @yorkwebsites_bot (yorkwebsites.uk/api/lead, kind "html",
  secret `ALERT_KEY`). Only his chat gets codes. Session: HttpOnly, Secure, SameSite=Lax cookie, 30 days.
- **Tabs:** Главное (money since 10 Dec vs $3,000, days left, today, open tasks), Что сделать (tasks and
  questions from the main Claude session with quick-answer buttons, a free-text reply and "Сделал"),
  Продажи (Stripe by product, gift vouchers), Рассылка (funnel per campaign), Расходы (Anthropic credit, Stripe fees).
- **Tasks:** D1 `reizedup-stats` (`migrations/`). The main session uses `Freelance/tools/ask.mjs`,
  `answers.mjs` and `watch-answers.mjs` with the key read from the encrypted secret store via the Freelance secret helper (alias `stats-api-key`; Cloudflare secret `STATS_API_HASH`).
- **Data:** Stripe live with `STRIPE_KEY` (cached 5 min in KV `STATS`), D1 `yw-assistant` and `yw-vouchers`
  read-only, and the tracker snapshot pushed by `Freelance/tools/push-stats.mjs` (secret `STATS_PUSH_HASH`).
- **Setup or key change:** `node tools/push-stats.mjs --setup` in the Freelance repo, then redeploy this project.
