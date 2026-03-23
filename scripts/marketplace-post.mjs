import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { chromium } from 'playwright';

const listingPath = process.argv[2] || './listing.json';
const resolvedListingPath = path.resolve(process.cwd(), listingPath);
if (!fs.existsSync(resolvedListingPath)) {
  console.error(`Listing file not found: ${resolvedListingPath}`);
  process.exit(1);
}

const listing = JSON.parse(fs.readFileSync(resolvedListingPath, 'utf8'));
const rl = readline.createInterface({ input, output });
const DEBUG_DIR = path.resolve(process.cwd(), './debug');
fs.mkdirSync(DEBUG_DIR, { recursive: true });

const CATEGORY_ALIASES = {
  'baby toys': ['Baby products', 'Baby toys', 'Toys & games', 'Toys', 'Baby and kids'],
  'headphones': ['Headphones', 'Electronics', 'Audio equipment', 'Portable audio']
};

const CONDITION_ALIASES = {
  'good': ['Good', 'Used - Good', 'Used good'],
  'like new': ['Like new', 'Used - Like New'],
  'fair': ['Fair', 'Used - Fair']
};

async function waitForHuman(prompt) {
  await rl.question(`${prompt}\nPress Enter when ready...`);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function norm(text) {
  return String(text || '').trim().toLowerCase();
}

function aliasList(kind, value) {
  const v = norm(value);
  if (kind === 'category') return [value, ...(CATEGORY_ALIASES[v] || [])].filter(Boolean);
  if (kind === 'condition') return [value, ...(CONDITION_ALIASES[v] || [])].filter(Boolean);
  return [value].filter(Boolean);
}

async function snapshot(page, name) {
  const safe = name.replace(/[^a-z0-9_-]+/gi, '-').toLowerCase();
  const png = path.join(DEBUG_DIR, `${safe}.png`);
  const html = path.join(DEBUG_DIR, `${safe}.html`);
  await page.screenshot({ path: png, fullPage: true }).catch(() => {});
  fs.writeFileSync(html, await page.content().catch(() => ''));
  console.log(`Saved debug snapshot: ${png}`);
}

async function firstVisible(page, locators) {
  for (const candidate of locators) {
    try {
      const locator = typeof candidate === 'string' ? page.locator(candidate).first() : candidate.first();
      if (await locator.count()) {
        if (await locator.isVisible().catch(() => false)) return locator;
        return locator;
      }
    } catch {}
  }
  return null;
}

async function clickIfFound(page, locators, label, options = {}) {
  const loc = await firstVisible(page, locators);
  if (!loc) {
    console.log(`Not found: ${label}`);
    return false;
  }
  try {
    await loc.click({ timeout: options.timeout ?? 8000, force: options.force ?? false });
    console.log(`Clicked: ${label}`);
    return true;
  } catch (err) {
    console.log(`Failed click: ${label} :: ${err.message}`);
    return false;
  }
}

async function clearAndType(locator, value) {
  await locator.click({ timeout: 8000, force: true }).catch(async () => {
    await locator.focus().catch(() => {});
  });
  const tag = (await locator.evaluate(el => el.tagName).catch(() => '') || '').toLowerCase();
  const contentEditable = await locator.evaluate(el => el.isContentEditable).catch(() => false);
  if (tag === 'input' || tag === 'textarea') {
    await locator.fill('', { force: true }).catch(() => {});
    await locator.fill(String(value), { force: true }).catch(async () => {
      await locator.type(String(value), { delay: 10 });
    });
    return;
  }
  if (contentEditable) {
    await locator.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A').catch(() => {});
    await locator.press('Backspace').catch(() => {});
    await locator.type(String(value), { delay: 10 });
    return;
  }
  await locator.fill(String(value), { force: true }).catch(async () => {
    await locator.type(String(value), { delay: 10 });
  });
}

async function fillField(page, spec) {
  const { label, value, selectors = [] } = spec;
  const regex = new RegExp(`^${escapeRegex(label)}$`, 'i');
  const containsRegex = new RegExp(escapeRegex(label), 'i');

  const candidates = [
    ...selectors,
    page.getByLabel(regex),
    page.getByPlaceholder(regex),
    page.getByRole('textbox', { name: regex }),
    page.locator(`input[aria-label*="${label}"]`),
    page.locator(`textarea[aria-label*="${label}"]`),
    page.locator(`div[role="textbox"][aria-label*="${label}"]`),
    page.locator(`input[placeholder*="${label}"]`),
    page.locator(`textarea[placeholder*="${label}"]`),
    page.locator('label').filter({ hasText: containsRegex }).locator('input, textarea, [role="textbox"], [contenteditable="true"]'),
    page.locator('[role="group"], [role="dialog"], form, div').filter({ hasText: containsRegex }).locator('input, textarea, [role="textbox"], [contenteditable="true"]')
  ];

  const field = await firstVisible(page, candidates);
  if (!field) {
    console.log(`Not found: ${label}`);
    return false;
  }

  try {
    await clearAndType(field, value);
    console.log(`Filled: ${label}`);
    return true;
  } catch (err) {
    console.log(`Failed fill: ${label} :: ${err.message}`);
    return false;
  }
}

async function pickFromOpenMenu(page, options) {
  for (const optionText of options) {
    const regex = new RegExp(`^${escapeRegex(optionText)}$`, 'i');
    const softRegex = new RegExp(escapeRegex(optionText), 'i');
    const candidate = await firstVisible(page, [
      page.getByRole('option', { name: regex }),
      page.getByRole('button', { name: regex }),
      page.getByText(regex),
      page.locator('[role="listbox"] *').filter({ hasText: regex }),
      page.locator('[role="dialog"] *').filter({ hasText: regex }),
      page.locator('[role="listbox"] *').filter({ hasText: softRegex }),
      page.locator('[role="dialog"] *').filter({ hasText: softRegex })
    ]);
    if (candidate) {
      await candidate.click({ timeout: 8000 }).catch(() => {});
      console.log(`Selected option: ${optionText}`);
      return true;
    }
  }
  return false;
}

async function tryTypeahead(page, options) {
  const active = page.locator(':focus');
  if (!(await active.count().catch(() => 0))) return false;
  for (const optionText of options) {
    try {
      await active.fill?.('');
    } catch {}
    try {
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A').catch(() => {});
      await page.keyboard.press('Backspace').catch(() => {});
      await page.keyboard.type(optionText, { delay: 10 });
      await page.waitForTimeout(800);
      const selected = await pickFromOpenMenu(page, [optionText]);
      if (selected) return true;
      await page.keyboard.press('ArrowDown').catch(() => {});
      await page.keyboard.press('Enter').catch(() => {});
      await page.waitForTimeout(800);
      return true;
    } catch {}
  }
  return false;
}

async function openDropdownAndPick(page, fieldLabel, optionText, kind = 'category') {
  const labels = aliasList(kind, optionText);
  const labelRegex = new RegExp(escapeRegex(fieldLabel), 'i');

  const openers = [
    page.getByRole('combobox', { name: labelRegex }),
    page.locator(`input[role="combobox"][aria-label="${fieldLabel}"]`),
    page.locator(`[role="combobox"][aria-label="${fieldLabel}"]`),
    page.getByRole('button', { name: labelRegex }),
    page.getByLabel(labelRegex),
    page.getByText(labelRegex),
    page.locator('[role="combobox"]').filter({ hasText: labelRegex }),
    page.locator('[role="button"]').filter({ hasText: labelRegex }),
    page.locator('label[role="combobox"]').filter({ hasText: labelRegex }),
    page.locator('label').filter({ hasText: labelRegex }).locator('..').locator('input, [role="combobox"], [role="button"]'),
    page.locator('div').filter({ hasText: labelRegex })
  ];

  const opener = await firstVisible(page, openers);
  if (!opener) {
    console.log(`Not found: ${fieldLabel}`);
    return false;
  }

  await opener.click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  await opener.press('ArrowDown').catch(() => {});
  await page.waitForTimeout(800);

  if (await pickFromOpenMenu(page, labels)) {
    console.log(`Selected: ${fieldLabel} -> ${optionText}`);
    return true;
  }

  if (await tryTypeahead(page, labels)) {
    console.log(`Selected via typeahead: ${fieldLabel} -> ${optionText}`);
    return true;
  }

  console.log(`Option not found: ${fieldLabel} -> ${optionText}`);
  return false;
}

async function clickTextToggle(page, texts, label) {
  const locators = texts.flatMap(text => {
    const regex = new RegExp(escapeRegex(text), 'i');
    return [
      page.getByText(regex),
      page.getByRole('switch', { name: regex }),
      page.getByRole('checkbox', { name: regex }),
      page.getByRole('button', { name: regex }),
      page.locator('[role="switch"], [role="checkbox"], [role="button"], div').filter({ hasText: regex })
    ];
  });
  return clickIfFound(page, locators, label);
}

async function clickEnabled(page, names, label) {
  for (const name of names) {
    const regex = new RegExp(`^${escapeRegex(name)}$`, 'i');
    const buttons = [
      page.getByRole('button', { name: regex }),
      page.locator('[role="button"]').filter({ hasText: regex }),
      page.getByText(regex)
    ];
    const button = await firstVisible(page, buttons);
    if (!button) continue;
    const disabled = await button.evaluate(el => el.matches(':disabled,[aria-disabled="true"]')).catch(() => false);
    if (disabled) {
      console.log(`${label} found but disabled`);
      continue;
    }
    try {
      await button.click({ timeout: 8000 });
      console.log(`Clicked: ${label}`);
      return true;
    } catch (err) {
      console.log(`Failed click: ${label} :: ${err.message}`);
    }
  }
  console.log(`Not found or disabled: ${label}`);
  return false;
}

async function collectRequiredHints(page) {
  const text = await page.locator('body').innerText().catch(() => '');
  const hints = [];
  for (const key of ['Category', 'Condition', 'Price', 'Title', 'Description']) {
    if (new RegExp(`${key}.*required|required.*${key}`, 'i').test(text)) hints.push(key);
  }
  if (hints.length) console.log(`Possible required fields still missing: ${hints.join(', ')}`);
}

async function main() {
  const userDataDir = path.resolve(process.cwd(), './browser-profile');
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    viewport: { width: 1440, height: 960 }
  });

  const page = context.pages()[0] || await context.newPage();

  console.log('Opening Facebook…');
  await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded' });
  await waitForHuman('Log in to Facebook in the opened browser if needed.');

  console.log('Opening Marketplace create page…');
  await page.goto('https://www.facebook.com/marketplace/create/item', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);

  console.log('Listing preview:');
  console.log(JSON.stringify({
    title: listing.title,
    price: listing.price,
    category: listing.category,
    condition: listing.condition,
    hideFromFriends: listing.hideFromFriends,
    images: listing.imagePaths?.length || 0
  }, null, 2));

  const imagePaths = (listing.imagePaths || []).map(p => path.resolve(process.cwd(), p));
  if (imagePaths.length) {
    const fileInput = await firstVisible(page, [
      'input[type="file"]',
      page.locator('input[accept*="image"]')
    ]);
    if (fileInput) {
      await fileInput.setInputFiles(imagePaths);
      console.log(`Uploaded ${imagePaths.length} image(s)`);
      await page.waitForTimeout(3000);
    } else {
      console.log('File input not found; skipping image upload.');
    }
  }

  await fillField(page, {
    label: 'Title',
    value: listing.title,
    selectors: ['input[aria-label="Title"]', 'input[name="title"]']
  });

  await fillField(page, {
    label: 'Price',
    value: listing.price,
    selectors: ['input[aria-label="Price"]', 'input[inputmode="numeric"]', 'input[name="price"]']
  });

  if (listing.category) await openDropdownAndPick(page, 'Category', listing.category, 'category');
  if (listing.condition) {
    const conditionPicked = await openDropdownAndPick(page, 'Condition', listing.condition, 'condition');
    if (!conditionPicked) {
      await clickIfFound(page, [page.locator('label[role="combobox"]').filter({ hasText: /Condition/i })], 'Condition opener');
      await page.waitForTimeout(800);
      await pickFromOpenMenu(page, aliasList('condition', listing.condition));
    }
  }

  await fillField(page, {
    label: 'Description',
    value: listing.description,
    selectors: ['textarea[aria-label="Description"]', 'textarea[name="description"]']
  });

  if (listing.hideFromFriends) {
    await clickTextToggle(page, [
      'Hide from friends',
      'Hide listing from friends',
      'Hide from Facebook friends'
    ], 'hide from friends');
  }

  await collectRequiredHints(page);
  await snapshot(page, 'after-fill');

  console.log('Review point reached after fill attempts.');
  await waitForHuman('Review the page visually now. Adjust anything manually if needed.');

  let step = 0;
  let publishClicked = false;
  while (step < 4) {
    const postNow = await clickEnabled(page, ['Publish', 'Post'], 'Publish');
    if (postNow) {
      publishClicked = true;
      console.log('Publish click attempted.');
      await page.waitForTimeout(2000);
      await snapshot(page, `after-publish-click-${step}`);
      break;
    }

    await choosePickupMethod(page, listing.pickupMethod);
    const nextClicked = await clickEnabled(page, ['Next'], 'Next');
    if (nextClicked) {
      step += 1;
      await page.waitForTimeout(1800);
      await snapshot(page, `after-next-${step}`);
      continue;
    }

    await collectRequiredHints(page);
    await snapshot(page, 'next-disabled');
    break;
  }

  if (!publishClicked) {
    console.log('Publish button not found or disabled. UI may have changed; complete final step manually in the open browser.');
    await snapshot(page, 'publish-not-ready');
  }

  await waitForHuman('Done. Press Enter to close the browser session, or keep it open and Ctrl+C the script if you prefer.');
  await context.close();
  await rl.close();
}

main().catch(async (err) => {
  console.error(err.message || err);
  try { await rl.close(); } catch {}
  process.exit(1);
});
