# ChassisCode: Engineering, Design & Agent Blueprint (v2)

Single source of truth. Read before changing code, adding packages or designing UI.
Workspace: `/Users/user/Developer/ChassisCode`

## 1. Vision

**Every car in the world, and every number shows where it came from.**

All makes, body types, markets and eras: hatchbacks, sedans, SUVs, pickups, vans, classics, EVs and sports cars.

What sets it apart: sourced figures, honest gaps, chassis and engine links, clear comparison and shareable pages.

## 2. Coverage in two levels

1. **Basic entry (broad):** make, model, generation, years, body type. Imported in bulk and labeled "Basic".
2. **Verified entry (deep):** full specs, engine links, sources and photos. Added by demand: most searched and requested first.

Coverage grows continuously and is never claimed to be complete.

Import sources to evaluate: Wikidata (open license, patchy), NHTSA vPIC (US market focus), Wikimedia Commons (photos, check each license).

Version 1: import basic entries, plus 30 verified cars mixed across body types, regions and eras. Include everyday cars such as the Toyota Corolla and Suzuki Alto, not only performance cars.

Pages: search and filters, car page, engine page, two-car comparison, share links, submit a correction or missing car.

Later: user garages, roads, meets, stories, sound clips, lap leaderboards, 3D.

## 3. Data rules (mandatory)

- No figure without a source. Unknown values are `null` and shown as "Not verified".
- Agents must never generate specs, lap times, dyno curves or quotes from memory.
- Labels: `official` (maker's document), `published` (named test or publication), `community` (reviewed submission).
- Check each source's terms before reusing its data. Don't scrape other databases.
- Photos need a license that allows use, with credit. No AI images of real models.
- Note market differences (for example JDM versus export power figures).

## 4. Data model

```json
{
  "code": "BNR34",
  "make": "Nissan",
  "model": "Skyline GT-R",
  "engineCode": "RB26DETT",
  "specs": {
    "hp": { "value": 280, "sourceId": "src_01", "confidence": "official", "market": "JDM" },
    "weightKg": { "value": null }
  }
}
```

- `Car`: as above, plus trim, years, drivetrain, photos.
- `Engine`: code, maker, configuration, displacement, aspiration, sources.
- `Source`: title, publisher, URL, date accessed, type.
- `Correction`: car, field, proposed value, source, status (`pending`, `accepted`, `rejected`).

Structure: Make, Model, Generation, Variant. Chassis codes are optional search aliases, because many cars have none that is well known and one code can cover several variants. Page addresses use names: `/cars/nissan/skyline/r34`. `/c/bnr34` redirects there.

Every car has `level` (`basic` or `verified`). The importer must be safe to rerun, keep the source of each record and never overwrite verified data.

## 5. Stack

React, Vite, Tailwind, Express, MongoDB with Mongoose, Zod, Vitest, Supertest, helmet, express-rate-limit.

- Database: local MongoDB or Atlas. `mongodb-memory-server` is a dev dependency for tests only.
- Search: normalize codes (`bnr-34` becomes `bnr34`), match names and codes, exact then prefix. Add fuzzy search later (Atlas Search if on Atlas).
- No login in version 1. Corrections go into a rate-limited queue that you review.
- Shared pages must be readable by search engines and link previews, so render car pages on the server or prerender them in batches.
- Add animation libraries only when a specific interaction needs one.

API: `GET /api/cars`, `GET /api/cars/:make/:model/:generation`, `GET /api/engines/:code`, `GET /api/compare?cars=toyota-corolla-e210,nissan-skyline-r34`, `POST /api/corrections`

## 6. Design

- Dark instrument style: background `#08090B`, surface `#111318`, text `#F3F4F6`, red accent `#E11D2E` used sparingly.
- Space Grotesk for headings, Inter for text, JetBrains Mono for figures.
- Signature element: a large name and chassis code plate at the top of each car page.
- Source labels sit beside figures and open on tap or keyboard.
- Works at 375px, visible focus, contrast at least 4.5:1, reduced motion respected, no bounce effects, no emojis in the UI.

## 7. Phases

Finish and check each phase before starting the next.

1. **Three different cars, end to end.** Corolla, Skyline R34 and one EV. Done when every figure opens its source and missing engine data displays correctly.
2. **Import and search.** Bulk basic entries with pagination, then 30 verified cars. Done when rerunning the import creates no duplicates.
3. **Comparison.** Two cars, differences, share link. Done when missing data displays correctly.
4. **Corrections and launch.** Review queue, prerendering, deploy. Done when a stranger can use it on a phone.
5. **Learn.** Show it to 10 car owners and enthusiasts and record what they search for and can't find. That decides version 2.

## 8. Definition of done

- Tests, lint and production build pass.
- No console errors or broken images.
- Checked at 375px and 1440px.
- No unsourced figures and no unexplained new packages.

## 9. Agent rules

- Work on one phase at a time.
- Ask before destructive commands, new dependencies or changes to this plan.
- Use Conventional Commits.
- Explain non-trivial changes with a short example.
