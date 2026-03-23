---
name: facebook-marketplace
description: Create and post Facebook Marketplace listings through a local Playwright browser flow that uses a persistent logged-in browser profile. Use when the user wants help pricing a secondhand item, drafting a Marketplace listing, grouping item photos, creating listing JSON files, or posting a listing from a machine that can open a local browser. Best for repeated Marketplace selling workflows with human-in-the-loop recovery when Facebook's UI changes.
---

# Facebook Marketplace

Use this skill to turn item photos and notes into Marketplace listings, then post them through a local browser automation flow.

## Workflow

1. Identify the item from the user's photos and notes.
2. Estimate a fair resale range.
3. Draft a title, price, condition, category, and description.
4. Create one listing JSON file per item. See `references/listing-schema.md`. Default to `hideFromFriends: true` and `pickupMethod: "Door pickup"` unless the user asks for something else.
5. Run `scripts/marketplace-post.mjs` from a local working directory that has:
   - Playwright installed
   - a reusable Chromium profile directory
   - access to the listing JSON and image paths
6. If Facebook blocks the flow, inspect debug screenshots/HTML and retry.

## Run the script

Typical setup in a local working directory:

```bash
npm install playwright
npx playwright install chromium
node /ABSOLUTE/PATH/TO/scripts/marketplace-post.mjs ./listing.json
```

The script expects the current working directory to contain or reuse:

- `./browser-profile/` for the persistent Facebook login
- `./debug/` for snapshots
- the listing JSON file and image paths

## Practical guidance

- Prefer simple, searchable titles.
- Start with a slightly optimistic list price, then negotiate down.
- Use plain-English category labels; the script has alias and typeahead fallbacks.
- Keep one item per JSON file for easier retries.
- If a user uploads many images for multiple items, group them into item sets first, then prepare listings one by one.

## Failure recovery

If the script does not publish successfully:

1. Read `references/troubleshooting.md`.
2. Inspect the latest `debug/*.png` and `debug/*.html` files.
3. Patch selector logic or category aliases if Facebook changed its UI.
4. Retry the same listing JSON.

## Notes

- This is best-effort browser automation, not a stable Marketplace API.
- It works best on a machine where the user can log into Facebook once and reuse the same browser profile.
- External posting is sensitive; keep the user informed before public actions.
