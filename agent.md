# ChassisCode — Complete Product & Engineering Blueprint

**Document purpose:** This is the expanded project source of truth for product direction, design, data integrity, architecture, feature scope, implementation order, and working rules. It expands the original `agent.md` blueprint while retaining its core principles.

**Project status:** Active implementation (Phases 0–8 complete; see **Section 21 — Live Implementation Status & New-Chat Handoff** at the bottom of this file for exact repo state, catalog counts, and launch readiness). Audit the actual source code before changing implementation.

---

## 1. Product identity

### Name
**ChassisCode**

### Core statement
**Find any car, see how it connects, and meet the people who love it.**

### Product concept
ChassisCode is an automotive engineering archive and enthusiast hub. It helps people discover vehicles, understand chassis and engine codes, inspect sourced specifications, compare generations, explore mechanical systems, and connect vehicles through their engineering and ownership communities.

It is **not a marketplace**. Do not add vehicle sale listings, pricing cards, dealer listings, or transactional marketplace flows.

### Product pillars
1. **Discover:** search by manufacturer, model, generation, variant, chassis code, or engine code.
2. **Verify:** show where every technical figure came from, its market context, and confidence category.
3. **Compare:** make differences between vehicles and generations easy to understand.
4. **Understand:** explain engines, components, systems, and engineering relationships interactively.
5. **Connect:** reveal shared platforms, engines, generations, owners, clubs, and enthusiast interests.
6. **Contribute:** let people submit corrections, missing vehicles, build notes, and community content under moderation.

### What makes ChassisCode different
The experience should be built around connections, visible proof, and useful interactive explanations—not a generic car catalogue. A user should be able to move from a chassis code to a vehicle record, from that vehicle to its engine, from the engine to other vehicles using it, and from there to an engineering explanation or owner community.

---

## 2. Audience and product principles

### Primary audiences
- Car enthusiasts researching a particular chassis or generation.
- Owners checking specifications, variants, and market differences.
- Students and curious users learning automotive engineering.
- People comparing everyday cars, classics, performance cars, EVs, and commercial vehicles.
- Hobbyists interested in photography, scale models, sim racing, DIY, and builds.

### Product principles
- Accuracy before volume.
- Clear provenance before confident-looking presentation.
- Useful interaction before decorative animation.
- Real content before empty feature placeholders.
- Mobile usability from the beginning.
- Build incrementally and validate with real enthusiasts.
- Never imply that the database covers every vehicle or every market.

---

## 3. Information architecture and navigation

The main navigation should be concise and consistent. Avoid duplicate navigation bars or multiple competing navigation systems.

### Main destinations
- **Explore** — homepage, search, featured vehicles, discovery paths.
- **Vehicles** — searchable vehicle archive and vehicle dossier pages.
- **Engines** — engine-code index and engine detail pages.
- **Compare** — side-by-side vehicle comparison.
- **Engine Bench** — interactive educational engine laboratory.
- **Family Tree** — relationships among vehicles, platforms, engines, and generations.
- **Community** — challenges, owner discussions, journals, clubs, and hobby areas.
- **My Garage** — saved, owned, previous, and dream vehicles.

The header should provide the primary navigation. On smaller screens, use a clear accessible mobile menu rather than adding a second row of navigation links beneath the header.

### URL and routing principles
Preserve established public URLs wherever possible:
- Vehicle pages: `/cars/:make/:model/:generation`
- Chassis-code resolver: `/c/:code` (resolves and redirects to the canonical vehicle page)
- Engine pages: `/engines/:code`
- Planned pages: `/compare`, `/lab`, `/family-tree`, `/hub`, `/garage`

Do not break existing shared links. Add redirects if a route must change. Vehicle and engine pages should have stable canonical URLs.

---

## 4. Visual direction — Engineering × Luxury

### Design concept
Use a hybrid of premium automotive editorial design and an engineering blueprint workshop. The site should feel precise, tactile, confident, and cinematic—not like a generic SaaS dashboard or an AI-generated collection of cards.

### Core palette
- Ground: `#0B2F55`
- Panel: `#0F3A66`
- Technical line: `#3D6A99`
- Primary ink: `#F4F8FC`
- Marking yellow: `#FFD23F`

Use the palette consistently. Maintain readable contrast and reserve yellow for important emphasis, active states, technical markers, and calls to action. Do not add random neon accents or gradients.

### Typography
- Display/headings: **Barlow Condensed**
- Body/UI: **IBM Plex Sans**
- Measurements, codes, data labels: **IBM Plex Mono**

Use the display face for strong editorial hierarchy, not every paragraph. Use monospaced typography where it reinforces technical precision.

### Visual language
Prefer:
- Large, confident editorial headings.
- High-quality licensed automotive photography.
- Technical drawings, section diagrams, dimension lines, labels, callouts, and measured data.
- Restrained borders and carefully composed surfaces.
- Strong negative space and deliberate image crops.
- Vehicle dossiers that feel like well-designed technical records.
- Small data visualizations when they explain a real relationship.

Avoid:
- Repetitive rounded card grids.
- Unnecessary gradients, glow, glassmorphism, or decorative blur.
- Emoji as interface decoration.
- Fake technical readouts that contain no useful information.
- Generic vehicle silhouettes presented as accurate body shapes.
- Constant background grids that compete with photography.
- Animation that delays access to content or navigation.

### Photography and visual assets
- Use photographs only when their license permits the intended use.
- Display photographer/creator credit and license information where required.
- Do not use AI-generated images as if they depict a real production vehicle.
- Do not use ripped 3D models, manufacturer badges, or copyrighted assets without permission.
- If a licensed photo is unavailable, show an honest placeholder rather than an unlicensed image.

---

## 5. Motion and interaction direction

### Overall motion
The chosen motion direction is **cinematic**, but cinematic must not mean slow, excessive, or difficult to use. Motion should support hierarchy, reveal engineering relationships, and make transitions feel intentional.

### Motion tools
Use tools only when a feature needs them:
- **Motion for React:** component transitions and interface state changes.
- **GSAP:** carefully controlled cinematic timelines and scroll-linked sequences.
- **React Three Fiber / Three.js:** interactive 3D engineering experiences.
- **SVG:** crisp diagrams, technical annotations, and lightweight illustrations.
- **CSS transitions:** simple hover, focus, and state feedback.

Do not install every library at the beginning. Add a dependency only when its first concrete use is ready and after reviewing bundle/performance impact.

### Suitable motion moments
- A restrained hero reveal.
- Technical line drawings assembling as a section enters view.
- Vehicle dossier transitions.
- A measured comparison overlay.
- Engine components moving in sync with an educational explanation.
- Family-tree relationships highlighting as the user explores them.

### Motion requirements
- Respect `prefers-reduced-motion`.
- Never hijack scrolling.
- Never block navigation or hide essential information behind an animation.
- Stop or reduce expensive off-screen animation.
- Provide a lighter mobile experience where appropriate.
- Keep keyboard focus and screen-reader state understandable.
- Avoid autoplaying sound.

---

## 6. Data integrity and research rules

These rules are mandatory across the entire project.

### No unsourced figures
- Every displayed technical figure must have a source record.
- Unknown values must be `null` and displayed as **Not verified**.
- Never invent specifications, power figures, torque curves, lap times, quotes, or reliability claims from model memory.
- Do not silently replace conflicting values with one preferred figure.
- Show source disagreements and explain differences when market, year, test method, or variant may account for them.

### Confidence categories
Use these categories consistently:
- **Official:** manufacturer documentation, official manuals, homologation documents, or equivalent primary material.
- **Published:** a named publication, technical test, or reputable secondary source.
- **Community:** a reviewed community submission with traceable supporting evidence.

A community submission is not automatically verified. Preserve review status and provenance.

### Coverage levels
- **Basic:** broad record with manufacturer, model, generation, years, and body type.
- **Verified:** deeper record with sourced specifications, engine links, market context, and licensed photos.

Coverage should grow based on demand. Never claim the archive is complete.

### Candidate data sources
Evaluate sources such as:
- Wikidata.
- NHTSA vPIC (recognize its US-market focus).
- Wikimedia Commons for images (check the individual file license and attribution requirements).

Check the terms and licenses of every source before importing or reusing data. Do not scrape other databases or assume that publicly visible data is free to reuse.

### Vehicle hierarchy
Use this hierarchy: `Make → Model → Generation → Variant`

Chassis codes are optional aliases, not mandatory primary identifiers. A chassis code may be absent, may cover multiple variants, or may be used differently across markets.

### Market differences
Record market context wherever relevant (for example, JDM and export-market specifications). Do not merge different market figures into one ambiguous value.

### Suggested source record fields
A source record should retain, where available:
- Title.
- Publisher / issuing organization.
- URL.
- Publication date.
- Date accessed.
- Source category (`official`, `published`, `community`).
- Market or region.
- Notes about the exact figure or claim it supports.

### Importer rules
- Imports must be safe to rerun.
- Preserve the origin/source of imported records.
- Do not overwrite verified data with lower-confidence imports.
- Normalize chassis and engine codes for searching (for example, remove spaces and punctuation for matching while preserving the original display form).
- Keep an audit trail for updates.

---

## 7. Core data model

The implementation may use Mongoose schemas, but the conceptual model should support these entities:

### Make
Manufacturer identity and metadata.

### Model
A manufacturer's model line, linked to a make.

### Generation
A generation of a model, with production years, body type, platform information, and market context where known.

### Variant
A specific trim, engine, drivetrain, or market variant. Do not force variant details into a generation-level record when they differ.

### Chassis code / alias
A normalized searchable code linked to the appropriate generation or variant. Preserve the original code and any market-specific naming.

### Engine
Engine code, manufacturer, configuration, displacement, aspiration, and sourced specifications. Link an engine to all known vehicle applications without assuming the relationship is exclusive.

### Specification
A typed value with:
- `value` (or `null`).
- Unit.
- Source reference(s).
- Confidence category.
- Market / region.
- Variant applicability.
- Notes where needed.

### Source
Publisher, title, URL, access date, publication date, category, market, and supporting context.

### Correction
Vehicle/engine reference, field, proposed value, explanation, source evidence, submitter context as permitted, review status (`pending`, `accepted`, `rejected`), and review timestamps.

### Community content
Plan separate records for build journals, owner notes, challenges, comments, clubs, and uploaded media. Include moderation status, reporting, and deletion lifecycle.

---

## 8. Main product pages and required experiences

### 8.1 Explore / homepage
**Purpose:** Introduce the archive and get users into a meaningful discovery path quickly.

Recommended structure:
1. Cinematic editorial hero with the ChassisCode identity.
2. Prominent chassis-code / vehicle / engine search.
3. A small featured-vehicle selection with licensed photography.
4. Generation discovery or an era/body-type exploration strip.
5. A useful two-vehicle comparison preview.
6. Engineering or engine feature of the week.
7. Family-tree or vehicle-connection preview.
8. Spot It / weekly challenge preview.
9. Community and hobby-corner entry points.
10. Footer with archive principles and source transparency.

Requirements:
- Search must work with normalized codes and names.
- Show meaningful empty, loading, and error states.
- Do not remove strong photography just to make room for an illustrative graphic.
- If a comparison uses dimensions, derive scale from sourced measurements.
- A generic outline may be labeled illustrative, but must never be represented as the actual vehicle body profile.

### 8.2 Vehicle dossier page
**Purpose:** A reliable, detailed record for one vehicle generation or variant.

Include:
- Make, model, generation, variant, and production years.
- Primary chassis code and aliases where applicable.
- Body type and market context.
- Licensed photography and visible attribution.
- Key sourced specifications with units and source labels.
- Engine, drivetrain, and platform relationships.
- Dimensions and weight where sourced.
- Related generations and related vehicles.
- Market differences and source disagreements.
- Confidence / coverage level.
- Correction submission entry point.

Unknown data remains visibly **Not verified**. Do not hide missing data in a way that implies it does not exist.

### 8.3 Engine detail page
**Purpose:** Explain an engine identity and its vehicle applications.

Include:
- Engine code, manufacturer, name, and configuration.
- Displacement and aspiration where sourced.
- Bore, stroke, cylinder count, power, and torque only when sourced.
- Related vehicles and variants.
- Engine-family relationships where verified.
- Technical illustration or original 3D asset when available.
- Source details, confidence, market, and disagreements.

Do not create performance claims or dyno curves without evidence.

### 8.4 Compare
**Purpose:** Help users understand meaningful differences between two vehicles.

Core interaction:
- Select two vehicles.
- Show dimensions and other comparable sourced measurements.
- Compare engine, drivetrain, power-to-weight, production years, generation, and market differences where data exists.
- Make missing values explicit.
- Allow a shareable comparison URL or graphic.

Important:
- Do not imply a measurement is comparable if units, market, variant, or measurement method differ.
- Proportional vehicle outlines must be based on verified geometry or explicitly labeled as illustrative.
- A dimension overlay must use actual sourced measurements.
- Keep the comparison usable on narrow mobile screens.

### 8.5 Engine Bench / Build Lab
**Purpose:** Teach how an engine works through a hands-on educational model.

Initial scope:
- One generic inline-four engine.
- Original generic components: crankshaft, pistons, connecting rods, cylinder block, and valves where feasible.
- Rotate or step through the four-stroke cycle.
- Play, pause, and step controls.
- Component selection with short explanations.
- Exploded-view mode.
- Bore and stroke controls.
- Live displacement calculation.
- Reset / camera controls.

Displacement formula:

$$V = \frac{\pi}{4} \times B^2 \times S \times N$$

Where:
- `B` = bore in millimetres.
- `S` = stroke in millimetres.
- `N` = number of cylinders.

For cubic centimetres, convert cubic millimetres to cubic centimetres by dividing by 1000.

The first version should be mechanically coherent and clearly educational. Do not call it a precise simulation of combustion, airflow, power, or reliability. Any simplified estimates must be labeled as such.

Before implementing the 3D experience, validate the component motion and four-stroke sequence. A visually impressive but mechanically misleading animation is not acceptable.

### 8.6 Family Tree
**Purpose:** Reveal verified relationships across the archive.

Possible connections:
- Vehicle generation to previous and next generations.
- Vehicle to platform.
- Vehicle to engine.
- Engine to other vehicle applications.
- Manufacturer to model families.
- Shared components or engineering relationships when supported by evidence.

Use an interactive graph with clear relationship labels. Do not draw a connection merely because two vehicles look similar. Every factual relationship should be traceable to a record or source.

### 8.7 Community Hub
**Purpose:** Make ChassisCode a place enthusiasts return to, not just a lookup tool.

Planned modules:
- Spot It: identify a generation or chassis from a visual clue.
- Weekly chassis-code challenge.
- Owner discussions / Ask an Owner.
- Build journals.
- Fix-it notes and maintenance experiences.
- Clubs and local meets.
- Engine sound submissions.
- Photography.
- Scale models.
- Sim racing.
- DIY and hobby projects.
- Build Lab challenges.
- Parts-fitment discussion, with careful safety and verification boundaries.

Build a small number of complete community features first. Do not ship a hub full of inactive buttons or "coming soon" placeholders.

User uploads must have reporting, moderation, and deletion processes before they are publicly displayed.

### 8.8 My Garage
**Purpose:** Let users create a personal automotive collection.

Planned capabilities:
- Saved vehicles.
- Owned, previously owned, and dream-car statuses.
- Vehicle passport / personal record.
- Build journals.
- Notes about modifications and maintenance.
- Shareable collections with privacy controls.

A browser-local prototype is acceptable only when clearly labeled as local to that browser. It is not a persistent account garage. Do not imply that localStorage data is synced, backed up, or available across devices.

Add accounts and server persistence only when the authentication and authorization design is ready.

---

## 9. Search and discovery

Search should support:
- Make and model names.
- Generation names.
- Chassis codes and aliases.
- Engine codes.
- Normalized code matching (case and punctuation insensitive).
- Exact match before prefix match.
- Clear suggestions and a useful no-result state.

Fuzzy search can be added later if the dataset and search infrastructure justify it. Do not make search results appear verified merely because a record exists.

---

## 10. Technical architecture

### Current intended stack
- Frontend: React, Vite, Tailwind CSS.
- Routing: React Router.
- Backend: Node.js and Express.
- Database: MongoDB with Mongoose.
- Validation: Zod.
- Testing: Vitest and Supertest.
- Security / API hardening: Helmet and rate limiting where appropriate.
- 3D: React Three Fiber / Three.js when Engine Bench work begins.
- Motion: Motion for React and/or GSAP only when a specific interaction requires them.
- `mongodb-memory-server`: development/testing only, not production database storage.

### Suggested frontend organization
```text
client/src/
  app/
    App.jsx
    routes/
  components/
    layout/
    navigation/
    automotive/
    technical/
    motion/
    ui/
  features/
    search/
    vehicles/
    engines/
    comparison/
    engine-bench/
    family-tree/
    community/
    garage/
  pages/
  api/
  hooks/
  styles/
  utils/
```

This is a target organization, not an instruction to move every file immediately. Audit the existing repository and migrate incrementally.

### Suggested backend organization
```text
server/
  models/
  routes/
  controllers/
  middleware/
  services/
  validators/
  utils/
```

Keep route handling, validation, business logic, and database models separated where that improves maintainability. Avoid unnecessary abstraction for a small feature.

### API surface to preserve / evaluate
Existing or previously referenced endpoints:
- `GET /api/cars`
- `GET /api/cars/:make/:model/:generation`
- `GET /api/engines/:code`
- `GET /api/compare?cars=...`
- `POST /api/corrections`

Before changing them:
- Inspect the actual implementation and response shapes.
- Preserve compatibility where possible.
- Validate path/query/body input.
- Add pagination to growing lists.
- Rate-limit public submission endpoints.
- Return useful error responses without leaking secrets.
- Add tests for success, invalid input, missing records, and server errors.

New endpoints for accounts, garage, community, uploads, or family-tree data should be designed only when those features are scheduled.

---

## 11. Security, privacy, and moderation

- Validate all untrusted input on the server.
- Use appropriate authentication and authorization before private garage or journal data is introduced.
- Never expose secrets or database credentials in frontend code.
- Rate-limit public correction and upload endpoints.
- Restrict upload types and sizes; validate actual file content, not just file extensions.
- Provide report, moderation, and deletion workflows for user-generated content.
- Make privacy settings understandable.
- Do not publish a user's garage or personal notes by default.
- Real-world guides involving brakes, fuel systems, high voltage, lifting, or other hazardous work require clear warnings, qualified mechanic review, and a note to follow local laws and manufacturer procedures.
- Parts-fitment and repair content must not be presented as guaranteed safe without appropriate evidence and review.

---

## 12. Accessibility, responsive design, and performance

### Accessibility
- Keyboard access for navigation, search, selectors, modals, and 3D controls.
- Visible focus states.
- Semantic headings and landmarks.
- Proper labels and accessible error messages.
- Adequate text contrast (target at least 4.5:1 for normal text).
- Reduced-motion support.
- Do not rely on color alone to communicate source confidence or status.

### Responsive testing
At minimum, test:
- 375px mobile width.
- A representative tablet width.
- 1440px desktop width.

Do not simply shrink desktop layouts. Reconsider content order, comparison layout, navigation, and interaction patterns for mobile.

### Performance
- Lazy-load 3D scenes and heavy modules.
- Use responsive, optimized WebP/AVIF photography where supported.
- Compress and size textures carefully.
- Split code by route/feature.
- Avoid expensive continuous animation when the user is not interacting.
- Provide a useful non-3D fallback.
- Monitor bundle size and real-device performance.

### SEO and sharing
- Prerender or server-render public vehicle and engine pages.
- Provide page titles, descriptions, canonical URLs, and social preview metadata.
- Use structured data only when the page content supports it.
- Keep shared URLs stable.
- Ensure a page is meaningful when opened directly, not only after navigating from the homepage.

---

## 13. Testing and definition of done

A feature is not complete because it looks correct in one screenshot.

### Required checks
- Relevant unit and integration tests pass.
- Lint passes.
- Production build passes.
- No console errors or broken assets.
- API behavior is checked.
- Keyboard and focus behavior is checked.
- Reduced-motion behavior is checked.
- Mobile and desktop layouts are checked.
- No unsourced technical figures.
- No unlicensed imagery or 3D assets.
- Empty, loading, error, and success states are handled.

### Feature-specific checks
- Search: exact, prefix, normalized code, no result, and error cases.
- Vehicle / engine pages: missing data, conflicting sources, market context, and direct URL loading.
- Compare: missing measurements, unit consistency, and share URL.
- Engine Bench: correct sequence, component labels, reset, mobile fallback, and reduced motion.
- Community: reporting, moderation, deletion, and privacy.
- Garage: ownership boundaries, persistence expectations, and private-by-default behavior.

---

## 14. Implementation roadmap

Build in stages. Finish and validate each stage before expanding scope.

### Phase 0 — Repository audit and baseline
- Inspect the actual repository, package files, routes, components, APIs, schemas, tests, and environment configuration.
- Record what works and what is incomplete.
- Run existing tests, lint, and build.
- Identify duplicated navigation, placeholder pages, local-only state, and misleading visualizations.
- Agree on a migration plan before broad refactoring.

**Exit criteria:** a verified codebase map, baseline test/build status, and prioritized implementation list.

### Phase 1 — Design system and global shell
- Establish palette, typography, spacing, borders, buttons, inputs, and technical labels.
- Redesign global header, footer, page width, and responsive navigation.
- Remove duplicate navigation.
- Establish reduced-motion and focus behavior.

**Exit criteria:** consistent responsive shell with no broken routes.

### Phase 2 — Explore / homepage
- Build the cinematic editorial hero and functional search.
- Add selected vehicle discovery and licensed imagery.
- Add a useful comparison preview and links to deeper features.
- Ensure loading, empty, and error states.

**Exit criteria:** a new visitor can find a vehicle or chassis code quickly on mobile and desktop.

### Phase 3 — Vehicle and engine dossiers
- Improve hierarchy, technical presentation, and source visibility.
- Preserve all existing data behavior and canonical URLs.
- Show missing values honestly.
- Add market context and related records.

**Exit criteria:** users can inspect a vehicle and trace its technical claims to sources.

### Phase 4 — Comparison
- Build two-vehicle selection and meaningful side-by-side data.
- Add verified dimension visualization.
- Add missing-data handling and shareable output.

**Exit criteria:** comparison is accurate, understandable, and useful on mobile.

### Phase 5 — Engine Bench
- Build the generic inline-four model.
- Validate mechanical sequence before adding cinematic polish.
- Add component labels, four-stroke controls, bore/stroke inputs, and displacement calculation.
- Optimize and provide fallback behavior.

**Exit criteria:** the experience teaches a mechanically coherent concept and works on supported mobile devices.

### Phase 6 — Family Tree and community foundation
- Build verified relationship graph.
- Implement one complete community interaction, such as Spot It or weekly code challenge.
- Add moderation before public submissions.

**Exit criteria:** relationships are evidence-based and the first community feature is genuinely usable.

### Phase 7 — Accounts and Garage
- Design authentication and authorization.
- Migrate from browser-only prototype to server-backed private collections.
- Add privacy controls and shareable public collections only with explicit user choice.

**Exit criteria:** user data is persistent, protected, and behaves as documented.

### Phase 8 — Quality, SEO, and launch
- Complete accessibility, performance, responsive, and regression testing.
- Prerender public pages.
- Verify image licensing and source records.
- Test deployment, environment variables, backups, and monitoring.

**Exit criteria:** stable public release with no known critical issues.

### Indicative solo-development estimate
A broad redesign and implementation of the above scope may take approximately **44–68 working days**, depending on the existing codebase, quality of available data, 3D asset complexity, backend readiness, and how much community/account functionality is included. Treat this as a planning estimate, not a deadline guarantee. A smaller staged release should come first.

---

## 15. Product validation

Do not build every planned feature before testing demand.

Start with one enthusiast group:
1. Invite around 10 car owners or enthusiasts.
2. Observe what they search for.
3. Ask which information they trust and what they cannot find.
4. Watch what they compare, save, or share.
5. Record repeated pain points.
6. Use that evidence to prioritize the next feature.

Measure useful behavior rather than vanity metrics:
- Successful searches.
- Searches with no result.
- Vehicle pages opened from search.
- Comparison creation and sharing.
- Corrections submitted and accepted.
- Challenge participation.
- Returning users.
- Community reports and moderation workload.

---

## 16. AI coding-agent workflow

Before editing:
1. Read this document and the repository's existing instructions.
2. Inspect the actual files related to the requested task.
3. Summarize the current behavior and affected files.
4. Identify API, data, route, dependency, and styling impacts.
5. Propose a small implementation plan.
6. Ask before destructive commands, broad migrations, or adding packages.

During implementation:
- Work on one feature at a time.
- Preserve existing functionality unless a change is explicitly approved.
- Avoid rewriting unrelated files.
- Do not fabricate data or source links.
- Keep components understandable and consistent with the existing code style.
- Add or update tests alongside behavior changes.
- Explain non-trivial decisions briefly.

After implementation:
- Run relevant tests, lint, and production build.
- Check the changed feature on mobile and desktop.
- Review keyboard and reduced-motion behavior.
- Check for console errors and broken assets.
- Update this document if an approved architectural or product decision changes.

### Git conventions
Use Conventional Commits, for example:
- `feat: add chassis code search`
- `feat: add vehicle comparison`
- `fix: handle missing engine specifications`
- `refactor: organize vehicle page components`
- `docs: update project blueprint`

Do not force-push, delete user work, overwrite configuration, or run destructive database commands without explicit approval.

---

## 17. Important notes about the redesign patch

The supplied redesign patch is a proposal and should **not** be applied blindly over the repository.

Before using any part of it:
- Inspect the current version of every affected file.
- Check whether the route or component already exists.
- Resolve duplicate navigation concerns in one place.
- Preserve existing API contracts and vehicle data.
- Confirm that the homepage does not lose useful licensed photography.
- Do not present generic illustrative vehicle outlines as accurate vehicle body shapes.
- Treat browser-local Garage storage as a prototype, not a real account feature.
- Rebuild and validate the Engine Bench mechanics before describing it as an accurate simulation.
- Review all new dependencies and ask before installing them.
- Apply changes incrementally and run tests after each feature.

The actual source repository must be inspected before producing a file-by-file implementation plan. This blueprint describes the intended product; it does not claim that the current repository already has the target architecture.

---

## 18. Photography and Image Quality Standards

Build ChassisCode around a carefully curated automotive photography library. Images are a core part of the product's identity and must maintain the quality of a premium automotive editorial publication.

### Image categories
1. Hero photography for the homepage and featured vehicles (`hero`).
2. Accurate vehicle identity photography for individual vehicle pages (`identity`).
3. Exterior and interior detail photography (`exterior`, `interior`).
4. Verified engine photography for engine detail pages (`engine`).
5. Technical illustrations and original engineering diagrams (`diagram`).
6. Community-submitted build photography (`community`).

### Image sourcing
- Prioritize properly licensed **Wikimedia Commons** photographs, **Unsplash**, **Pexels**, direct photographer permissions, original photography, and appropriately licensed stock.
- Never assume an image is free to use simply because it appears in Google Images.
- Verify the exact vehicle generation before associating an image with a vehicle record.
- Never use manufacturer media/press photographs without verifying their usage permissions and attribution terms.
- Do not hotlink random third-party image URLs as the permanent image system.
- Do not use AI-generated vehicle images as factual reference photographs.

### Image metadata
Store the image source URL, source page URL, source library name, photographer/author, license and license URL, attribution requirements, vehicle/engine association, image category, focal point alignment, and verification status (`verified`, `pending`, `unverified`).

### Visual standards
- Use high-resolution photography with consistent editorial presentation (`16:10` standard frame and horizon-aligned `focalPoint`).
- Prefer WebP/AVIF optimized derivatives when hosting local/CDN assets.
- Use responsive image sizes, lazy loading (`decoding="async"`), and descriptive alt text.
- Preserve image quality and avoid destructive cropping.
- Keep image attribution accessible alongside every photograph.
- Never display an unverified image as an official vehicle reference.

### Design integration
- **Homepage:** cinematic editorial photography for verified entries, honest catalog framing for basic entries.
- **Vehicle pages:** accurate, consistent vehicle photography with multi-photo gallery support and a Blueprint Technical Record Plate when no verified photo exists yet.
- **Engine pages:** real verified engine photographs alongside technical illustrations.
- **Engine Bench:** original 3D models and precision CAD engineering visualizations.
- **Community:** properly attributed user-submitted photographs.

---

## 19. Animation Stack & Modular Engine Bench Architecture

Introduce animation libraries strictly in order, only when the relevant feature is ready:
1. **`gsap` (with `ScrollTrigger`)** — homepage reveals, scroll-based dossier storytelling, and smooth exploded-view component separation.
2. **`three`, `@react-three/fiber`, `@react-three/drei`** — lazy-loaded modular 3D Engine Bench (`client/src/features/engine-bench/`) with an accurate procedural Inline-4 engine, orbit controls, X-ray block, exploded view, live bore/stroke geometry updates, and 2D CAD cutaway fallback.
3. **`motion`** — everyday React UI transitions (galleries, tabs, panels, expandable specs).
4. **`lenis`** — controlled smooth scrolling on long dossiers synced with GSAP `ScrollTrigger`.
5. **`Theatre.js`** — curated cinematic 3D camera/lighting timelines and advanced educational modules.

Heavy 3D bundles must stay code-split (`React.lazy`) to `/lab` (and optional hero accents) and respect `prefers-reduced-motion` and mobile viewports.

---

## 20. Non-negotiable project rules

1. ChassisCode is an automotive archive and enthusiast hub, not a marketplace.
2. Every technical figure needs a traceable source.
3. Unknown values remain `null` and display as **Not verified**.
4. Preserve source disagreements and market context.
5. Chassis codes are aliases, not universal primary identifiers.
6. Do not use unlicensed photos, ripped 3D assets, or misleading AI vehicle imagery.
7. Motion must explain, guide, or clarify—not obstruct.
8. Support reduced motion, keyboard use, and mobile layouts.
9. Do not ship empty placeholders as completed features.
10. Build one feature at a time and validate it with real users.
11. Ask before destructive changes or new dependencies.
12. Tests, lint, production build, and real-device checks are part of done.

---

## 21. Live Implementation Status & New-Chat Handoff

*Keep this section updated at the end of every completed phase so any new chat opened in this repository immediately knows the exact state.*

- **Last updated:** 2026-12-26 (Phase 8 Quality, SEO & Launch complete — Phases 0–8 finished).
- **Catalog & Data State:**
  - **996 vehicles** across **49+ automakers** (`60` hand-verified dossiers in `phase1Data.js`, `phase2VerifiedData.js`, `phase3IconsData.js` + `936` multi-year `2000–2026` NHTSA vPIC basic entries across 47 brands in `server/src/importers/snapshots/nhtsaBasicSnapshot.json`).
  - **381 Basic entries enriched** via Wikidata SPARQL (`CC0`, `server/src/importers/snapshots/wikidataEnrichmentSnapshot.json`) with licensed Wikimedia Commons photos (`441` total photographed vehicles), `189` verified millimeter dimension sets, and `75` curb weights (`src_wikidata_cc0`).
  - **51 verified engines** with real factory codes and vehicle links.
- **Completed Phases:**
  - **Phase 0–3:** Full MERN scaffold, Blueprint Workshop design system (`#0B2F55` / `#0F3A66` / `#3D6A99` / `#FFD23F`), ranked normalized search + pagination + facets, canonical `/cars/:make/:model/:generation`, `/c/:code`, `/engines/:code`, `LicensedPhoto` (`16:10`, MD5 Wikimedia CDN + full-res fallback, verification guard, Technical Record Plates).
  - **Phase 4:** `/compare` with unit-safe diffs, aligned Blueprint comparison table, shareable URLs, and **Verified Dimension Overlay** (`DimensionOverlay.jsx`, `dimensionOverlay.js` — Side `L × H` & Top Plan `L × W` proportional envelopes on `/compare` and `/cars/...`).
  - **Phase 5:** `/lab` lazy-loaded 3D **Engine Bench** (Three.js + R3F + Drei dark-chrome studio cutaway, `I1`/`I2`/`I3`/`I4`/`I6`/`90° V8`, `60–115 mm` bore & `55–115 mm` stroke up to `9.56 L`, GLSL turbulent combustion shader, toothed cam gears, animated roller timing chain, exploded view, component inspector, 2D CAD fallback).
  - **Phase 6:** `/family-tree` (3-column hierarchical Blueprint engineering tree: Root Brand → Chronological Generations → Converging Shared Engines, backed by `GET /api/family-tree`) and `/hub` (**Spot It** chassis/vehicle challenge + **Submit Sourced Spec** & transparent pending Moderation Queue backed by `GET/POST /api/corrections`).
  - **UI/UX & Theme Overhaul (Midnight Carbon & Motorsport Red):** Re-themed the entire frontend onto a modern enthusiast palette (`#0A0B0E` matte carbon ground with subtle ambient red/cyan glow, `#12141A` gunmetal cards, `#1A1E28` elevated surfaces, `#FF3B30` motorsport red primary accent, `#22D3EE` nitro cyan secondary accent, WCAG-compliant `#525C70` control borders) via Tailwind v4 `@theme` tokens plus matching SVG diagrams and 3D Engine Bench stage. Also shipped Skip-to-Main-Content, `/` quick chassis jump, 404 screen, CLS-free skeletons + Retry states across all pages, unified catalog cards, `SourceBadge` mobile sheet + focus management, grouped `CarPage` specs + click-to-copy + `mm/in` `DimensionOverlay`, shared WAI-ARIA `VehiclePicker`, `ComparePage` winner polarity + working `Differences only` filter + sticky matrix + inline swap, `FamilyTreePage` accessible SVG + non-overlapping lanes + URL deep-linking, `CommunityHubPage` picker + inline validation + Spot It shortcuts, and viewport-first tabbed `EngineBench3D` with in-place material mutation, WebGL context-loss recovery, lifted 2D/3D state, and keyboard shortcuts.
  - **Phase 7:** `/garage` & `/garage/u/:username` (**Accounts & My Garage**): `User` + `GarageItem` models, zero-dep `node:crypto` `scrypt` password hashing + HMAC-SHA256 Bearer tokens (`server/src/utils/authToken.js`, `server/src/middleware/auth.js`), `POST /api/auth/register|login`, `GET /api/auth/me`, `PATCH /api/auth/me/privacy`, private-by-default `/api/garage` CRUD (`GET|POST|PATCH|DELETE`) with strict per-user ownership isolation, explicit opt-in `GET /api/garage/public/:username`, `AuthContext`, `GaragePage.jsx`, `PublicGaragePage.jsx`, and **Save to Garage** action on `CarPage.jsx`.
  - **Animation Stack Phase B:** Added `motion` (`MotionConfig reducedMotion="user"` + restrained `AnimatePresence` transitions across `Navbar`, `SourceBadge`, `CarPage` gallery, `GaragePage` inline editor, and `CommunityHubPage` Spot It reveal) and `lenis` (`useSmoothScroll` synced with GSAP `ScrollTrigger`, active only on fine-pointer non-reduced-motion devices).
  - **Phase 8 (Quality, SEO & Launch):** Blueprint `#0B2F55`/`#FFD23F` `index.html` + OpenGraph/Twitter baseline, `usePageMeta` hook (title, description, canonical, OG/Twitter, sourced-only `Car` JSON-LD across all pages), dynamic `GET /robots.txt` + `GET /sitemap.xml`, `seoSpa.js` production SPA serving with server-side meta/JSON-LD injection for `/cars/...` and `/engines/...`, `assertProductionEnv()` guard + updated `.env.example`, route-level `React.lazy` splitting, and Vite `manualChunks` (`index` chunk reduced from 738 kB to 108 kB / 25 kB gzip).
- **Next Planned Phases:**
  - All core blueprint phases (0–8) are complete. Ready for production deployment, user validation (Section 15), or optional future enhancements (e.g., Theatre.js 3D timelines, expanded community modules).
- **Verification Commands:**
  - Server: `cd server && npm run lint && npm test` (27/27 Vitest tests passing)
  - Client: `cd client && node --test src/utils/*.test.js && npm run lint && npm run build` (8/8 unit tests passing)
  - Local dev: `cd server && USE_IN_MEMORY_DB=true npm run dev` (`:5000`) and `cd client && npm run dev` (`:5173`)

---

**End of ChassisCode Complete Product & Engineering Blueprint**
