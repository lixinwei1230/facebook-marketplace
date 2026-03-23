# facebook-marketplace

OpenClaw skill + Playwright helper for drafting and posting Facebook Marketplace listings from a local logged-in browser profile.

## What it is

This repo packages a reusable OpenClaw skill named `facebook-marketplace` plus the browser automation script used to post listings.

## What it does

- estimate a fair secondhand listing price
- turn item photos into a title, price, category, condition, and description
- create one listing JSON file per item
- post through Facebook Marketplace using Playwright and a persistent Chromium profile
- save debug screenshots and HTML when Facebook's UI shifts

## Constraints

This is **best-effort local browser automation**, not an official Facebook Marketplace API integration.

Requirements:
- local machine with Chromium/Playwright support
- Facebook login in the persistent browser profile
- occasional selector maintenance when Facebook changes UI

## Repo layout

- `skill/` — OpenClaw skill files
- `scripts/` — posting script for local execution
- `examples/` — example listing JSON

## Local usage

```bash
npm install
npm run install-browsers
node ./scripts/marketplace-post.mjs ./examples/listing.example.json
```

## Skill packaging

The skill source lives in `skill/` and can be packaged with OpenClaw's skill packaging tools.
