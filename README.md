# facebook-marketplace

A reusable OpenClaw skill plus a local Playwright helper for drafting and posting Facebook Marketplace listings from a machine that already has a logged-in Facebook browser profile.

## What this repo is for

This repo is meant for OpenClaw users who want an agent to help with a repeatable selling workflow:

1. identify an item from photos
2. estimate a fair secondhand price
3. draft a Marketplace title, category, condition, and description
4. create one listing JSON file per item
5. post through Facebook Marketplace using local browser automation

This is **best-effort browser automation**, not an official Facebook Marketplace API integration.

## What is included

- `skill/facebook-marketplace/` — the OpenClaw skill source
- `scripts/marketplace-post.mjs` — the local Playwright posting script
- `examples/listing.example.json` — example listing input
- repo docs for setup and troubleshooting

## What the skill does well

- works well for repeated Marketplace listings from a single machine
- reuses a persistent Chromium profile so Facebook login can be reused
- fills common fields automatically
- handles category/condition selection with alias + typeahead fallbacks
- saves debug screenshots and HTML when Facebook changes its UI
- supports iterative repair when Marketplace inserts extra steps

## Constraints

Use this with realistic expectations.

Requirements:
- macOS/Linux/Windows machine that can run Playwright/Chromium
- a local Facebook session in the persistent browser profile
- willingness to maintain selectors occasionally when Facebook changes UI

Non-goals:
- guaranteed zero-maintenance automation forever
- remote server posting without a browser session
- official Facebook API support

## Quick start

### 1) Install dependencies

```bash
npm install
npm run install-browsers
```

### 2) Prepare a listing JSON file

Start from the example:

```bash
cp ./examples/listing.example.json ./listing.json
```

Example shape:

```json
{
  "title": "Apple AirPods Max Silver with Smart Case",
  "price": "279",
  "category": "Headphones",
  "condition": "Good",
  "description": "Apple AirPods Max in Silver, fully functional and in good condition.",
  "hideFromFriends": true,
  "pickupMethod": "Door pickup",
  "imagePaths": ["./example-photo.jpg"]
}
```

### 3) Run the posting script

```bash
node ./scripts/marketplace-post.mjs ./listing.json
```

**Important first-run note:**
On the first run, the script creates a fresh persistent Chromium profile in `./browser-profile/`.
You must log into Facebook inside that browser profile before Marketplace posting will work.
After that, later runs can reuse the same login.

The script will:
- open a persistent Chromium profile
- reuse your Facebook login if present
- pause so you can log in on the first run if needed
- open Marketplace create-item flow
- upload images
- fill title, price, category, condition, and description
- try all required `Next` steps until `Publish`/`Post` appears
- save debug artifacts if blocked

## OpenClaw skill usage

The skill source lives in:

- `skill/facebook-marketplace/`

That skill is designed to help an OpenClaw agent:
- turn photos into listing drafts
- produce listing JSON files
- run the local posting script
- inspect debug output and repair selector drift

If you want to package the skill for distribution, use OpenClaw's skill packaging flow on:

- `skill/facebook-marketplace/`

## Recommended user workflow

For one item:
1. send item photos to the agent
2. let the agent identify the item and estimate price
3. let the agent create the listing JSON
4. run the posting script locally
5. inspect debug screenshots if Facebook blocks a step

For many items:
1. group photos by item first
2. create one listing JSON per item
3. run posting sequentially item by item
4. reuse the same browser profile for all items

## What to tell OpenClaw

These example prompts are the fastest way for another OpenClaw user to get value from this skill.

### Single item

- "Research a fair secondhand Facebook Marketplace price for this item, write the listing, and prepare a listing JSON for the facebook-marketplace skill."
- "Use the facebook-marketplace skill to identify this item from the photos, suggest a price, and get it ready to post."
- "Draft a Marketplace listing for this item and run the local Marketplace posting script."

### Multiple items

- "Group these photos into separate Marketplace listings, estimate prices, and prepare one listing JSON file per item."
- "I am selling a bunch of household items. Group the photos, write titles and descriptions, and get them ready for the facebook-marketplace posting workflow."
- "Prepare batch Marketplace listings from these photos, then post them one by one using the facebook-marketplace script."

### Debugging / repair

- "The facebook-marketplace script got stuck. Inspect the debug screenshots and HTML, figure out what Facebook changed, patch the workflow, and retry."
- "Marketplace did not publish the item. Use the debug files to find the missing step and fix the script."

### Good operator notes to include

If the user knows them, these details help a lot:
- pickup city or neighborhood
- whether accessories / box / charger are included
- visible flaws or defects
- whether they want a quick sale or best price
- whether they want `Hide from friends` enabled

## Repo layout

```text
facebook-marketplace/
├── README.md
├── package.json
├── examples/
│   └── listing.example.json
├── scripts/
│   └── marketplace-post.mjs
└── skill/
    └── facebook-marketplace/
        ├── SKILL.md
        ├── references/
        │   ├── listing-schema.md
        │   └── troubleshooting.md
        └── scripts/
            └── marketplace-post.mjs
```

## Troubleshooting

Typical failure modes:
- browser profile lock from another Chromium instance
- category or condition selector drift
- extra Marketplace steps like delivery method
- `Next` disabled because a required field was not accepted
- `Publish` hidden behind another intermediate step

When blocked, inspect the generated debug files in the working directory:
- `./debug/*.png`
- `./debug/*.html`

## Good fit vs bad fit

Good fit:
- repeat selling workflows
- local machine automation
- user already logged into Facebook
- agent-assisted draft + repair loop

Bad fit:
- users expecting a stable API product
- users without a local browser session
- high-trust enterprise automation with no manual fallback

## Why this exists

The hard part is not just clicking buttons. The real value is the reusable workflow around:
- pricing secondhand items quickly
- structuring listing data consistently
- grouping item photos
- mapping human-friendly categories to Marketplace UI
- recovering when Facebook changes the flow

That is exactly the kind of job an OpenClaw skill is good at.
acebook changes the flow

That is exactly the kind of job an OpenClaw skill is good at.
