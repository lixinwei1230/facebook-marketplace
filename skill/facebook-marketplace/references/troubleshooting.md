# Troubleshooting

## Script starts but does not post

Check `./debug/*.png` and `./debug/*.html` in the working directory.

Common causes:

- Facebook inserted an extra step like delivery method
- category selector wording changed
- condition selector wording changed
- the browser profile is not logged in
- the existing browser profile is locked by another Chromium instance

## Browser profile lock

Symptom:
- Playwright fails with a `SingletonLock` / profile lock error

Fix:
- close the previous browser session cleanly
- rerun the script

## Next is disabled

Usually means one or more required fields were not accepted.

Check:
- title
- price
- category
- condition
- description
- delivery method step after the first Next

## Publish not found

Facebook may still be on an intermediate step.
Try another `Next` before searching for `Publish` or `Post`.

## Good recovery workflow

1. inspect latest debug screenshot
2. inspect page text or HTML if needed
3. patch selectors or aliases
4. rerun on the same listing JSON
