# Listing JSON schema

Use one JSON file per item.

```json
{
  "title": "Fisher-Price Kick & Play Piano Gym",
  "price": "25",
  "category": "Baby toys",
  "condition": "Good",
  "description": "Clean and fully usable with normal signs of use.",
  "hideFromFriends": true,
  "imagePaths": ["../../media/inbound/example.jpg"]
}
```

## Fields

- `title`: Marketplace title
- `price`: string or number; keep it simple like `25` or `279`
- `category`: human-friendly category label; the script uses aliases and typeahead
- `condition`: usually `Good`, `Like new`, or `Fair`
- `description`: listing body text
- `hideFromFriends`: boolean; defaults to `true` if omitted
- `pickupMethod`: optional; defaults to `Door pickup` if omitted
- `imagePaths`: array of local image paths

## Common category hints

- AirPods Max -> `Headphones`
- Baby piano gym -> `Baby toys`
- Generic household item -> start with the closest plain-English label and let the script try aliases

## Notes

- Use absolute paths only if you know the local machine setup; relative paths are more portable.
- Keep one listing per file so retries are simple.
