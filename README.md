# VP Military Supply Simulator

A standalone, unofficial Civilization V: Vox Populi companion. The first prototype models major civilizations from Ancient to Information era, with a default 400-turn timeline. No dependencies, network requests, or server required. `index.html` is a generated, self-contained page that can be opened locally or served directly by GitHub Pages.

## Run and deploy

Open `index.html` in a browser. For local serving, run `python -m http.server 8000` in this directory and open `http://localhost:8000`.

Create a public repository named `vp-supply-simulator` on GitHub (under `nobubblegums`, if desired), then put the contents of this directory in its root. In Settings → Pages, select **Deploy from a branch**, `main`, and `/ (root)`. The page uses no absolute asset paths, and no build step is required on GitHub. The repository and Pages must be created by an account with the appropriate permission.

## Layout

- `src/rules.js`: pinned rules, editable defines, difficulty values, eras and palette.
- `src/supply.js`: pure supply calculation; integer division and stage ordering mirror the major-civ DLL path.
- `src/players.js`: independent player records and synthetic initialization templates; checkpoint interpolation.
- `src/app.js`: player roster, timeline, SVG chart, breakdown, editor, import/export.
- `src/template.html`, `src/style.css`: presentation.
- `build.py`: regenerates standalone `index.html` from the source files. Run after changes: `python build.py`.
- `tests/engine.test.cjs`: `node tests/engine.test.cjs` (Node.js, no packages).
- `tests/browser.py`: offline DOM smoke test using Python Playwright and Chromium; default Chromium executable `/usr/bin/chromium`. Storage is mocked in this test, so it tests serialization, not origin-backed browser persistence. `python tests/browser.py`.

## How to use

Select a player and turn; the chart and the detailed source / penalty breakdown update together. Add, duplicate, rename, hide, delete, or reinitialize players (maximum 10, minimum 1). The three defaults are human-controlled hypothetical empires, not actual observed players. AI handicap behavior is available independently. Changing a snapshot creates or edits the selected turn's checkpoint; changes are not automatically propagated into later snapshots. Technology, military size, weariness and populations of persistent cities interpolate using rounded integer values; other variables step at checkpoints. City IDs preserve identity across snapshots. The global era is a shared editable step timeline, distinct from player era. Starting era changes its base supply bonus; it does not regenerate the timeline. Scenario JSON can be exported and reimported; localStorage is used when available.

Advanced settings allow both rules and scenario changes. The marginal analysis calculates isolated changes at the selected turn, not an actual predicted game outcome. A technology increment does not change player era or unlock buildings automatically. Rules are applied identically to all players, except player-level handicap and trait modifiers. For same-conditions comparisons, duplicate a player then adjust a single input.

## Source authority and limitations

Pinned upstream: [`VoxPopuliTeam/Vox-Populi@30c62b947f67a827efc4a6dcce5d3f60f10a5018`](https://github.com/VoxPopuliTeam/Vox-Populi/commit/30c62b947f67a827efc4a6dcce5d3f60f10a5018). Source attribution inspired by [`nobubblegums/Community-Patch-DLL@bugfix/supply-breakdown`](https://github.com/nobubblegums/Community-Patch-DLL/tree/bugfix/supply-breakdown). The upstream fork was read only, no modifications made. The newer supply balance is present and the major-civ calculation matches the older branch. The current version has not been run against the effective Civ5DebugDatabase.db or a live DLL.

Relevant source files (paths relative to pinned upstream):

| File | Evidence |
|---|---|
| `CvGameCoreDLL_Expansion2/CvPlayer.cpp` (GetUnitSupplyTechProgress, GetUnitSupplyBreakdown, GetNumUnitsSuppliedByHandicap/Cities/Population, GetNumEffectiveCities, GetSupplyReductionFromWarWeariness, calculateUnitProductionMaintenanceMod, calculateUnitGrowthMaintenanceMod) | Arithmetic and ordering, including asymmetric rounding of flat and population supply; AI uses player handicap plus game AI bonus. |
| `(2) Vox Populi/Database Changes/Difficulty/DifficultyChanges.xml` | Base supply by difficulty, +1 per city, 20% population, AI bonus values. AI_DEFAULT supply entries omitted and default to zero. |
| `(2) Vox Populi/Database Changes/DefineChanges.sql` | 100 era reduction coefficient, both 100 tech multipliers, 30% puppet contribution, 5% growth/production penalties. |
| `(1) Community Patch/Database Changes/Defines/CoreDefineChanges.sql` | Weariness supply cap 34%, cost increase 75%, growth cap 70%. Production cap 70 is indicated in C++ comments; verify against effective DB. |
| `(2) Vox Populi/Database Changes/WorldChanges.sql` | 5% city divisor penalty for all stock map sizes. |
| `(2) Vox Populi/Database Changes/Tech/EraSweeps.sql` | Starting era bonuses 1–7 beyond Ancient. |
| `(2) Vox Populi/Database Changes/Tech/TechTreeSweeps.sql` | 82 distinct technology identifiers in prerequisite sweep, used as an inferred default denominator (not a verified count of the loaded Technologies table). |
| `(2) Vox Populi/Database Changes/Policies/Authority.sql` | Dominance (`POLICY_MILITARY_CASTE`) +5 global flat supply. |
| `(2) Vox Populi/Database Changes/City/Buildings/BuildingChanges.sql`, `BuildingChanges2.sql`, `NewBuildings.xml` | Barracks, Armory, Military Academy, Lighthouse, Harbor, Seaport and Stable +1 local flat; Heroic Epic +3; most ordinary building population modifiers removed. |

Source attribution groups weighted puppet contributions separately, shows raw fractional components before reductions, and reconciles integer truncation/clamps explicitly. Global population supply is exposed as building vs other/policy inputs for interpretability, combined into the effective rate. The user manually specifies accumulated GP supply; the simulator does not model GP event triggers. Military maintenance-free units and supply-free units are distinct; only supply-free units reduce supply usage. City-states/barbarians, actual tech/building/policy unlock validation, trait selection by civilization, defeated players, and game-speed-specific timelines are not modeled in this prototype. Preset city populations, technologies, policy and building acquisition turns, military sizes, Great People and war weariness are synthetic and editable; building totals use approximate acquisition schedules with illustrative coastal/horse access. They are not empirical game data. The simulator does not model growth or production feedback into future turns. Map size has no separate selector because the pinned stock world rules use the same coefficient for all sizes. The timeline length is 400 turns by default; imports can supply 8–800 turns, but the UI does not yet expose game length editing.

## Verification

Engine regression tests cover base/flat/pop arithmetic, separate rounding stages, puppet aggregation, technology divisors, global vs player era, AI defaults, weariness and penalties; all 1,203 turn/player combinations produce valid integer totals. Offline Chromium tests cover checkpoint editing, city addition, player addition/duplication/removal and cap enforcement, overlays, scenario serialization and mobile width. Direct local/localhost navigation was blocked in the authoring environment, so deployed navigation and real localStorage persistence have not been verified. In-game verification is outstanding.

## v0.2: comparative balance experiments

Current VP is a protected reference. The second default scenario, Simplified supply, implements the proposal as an editable interpretation: remove era reduction; lower handicap base by 5 (Prince 15 → 10); halve both tech divisor multipliers (100 → 50); remove +1 automatic per-city supply (including AI); replace the empire-wide divisor with a population-only rate reduction of 50 basis points per effective city, applied to each city's combined rate before the tech divisor, floored at zero. At 20 effective cities, a 20% unmodified population rate becomes 10%. Optional delayed technology reduction can be configured by setting its starting era to Atomic (after Modern); this gates the full tech divisor rather than gradually introducing it. Defaults for the base decrease and tech multiplier are provisional, not numbers specified by the proposal. The existing Authority bonus remains unchanged. No new policy bonuses, coastal-building changes or naval supply are implemented. Building totals are aggregate inputs, so proposals that change individual building bonuses require further source attribution. City penalty count is configurable as effective or all cities.

The shared player pool and shared technology denominator prevent confounding across scenarios. Add or duplicate up to five scenarios; switch between within-scenario details and comparison charts, shared-scale absolute/difference/percent plots, aggregate reports, era-average impact matrices, and CSV export. v0.1 imports migrate automatically, retaining custom rule coefficients as an additional proposal. No scenario-specific player trajectory overrides yet. All project settings are stored/exported together. Current VP's formula remains the pinned reference and has no new structural modifiers applied.

## v0.3: named player-level supply sources

Supply sources are now toggles attached to player timeline checkpoints. A checkbox applies from the selected turn onward (or only to the current checkpoint if selected). Common and Teocalli buildings apply to all cities; Lighthouse, Harbor and Seaport each give +1 flat to coastal cities only. A city has an explicit `coastal` flag; new cities default to inland. Wonders apply once, in the first non-puppet city (capital approximation; if all are puppets, first city). Motherland Calls and Royal Guardhouse apply their local population percentage only to that city. Ikanda and Barbican replace their normal building's contribution; other unique buildings are optional. No prerequisite/civilization/wonder-exclusivity constraints are enforced. Named values are from pinned VP 30c62b9: BuildingChanges.sql, BuildingChanges2.sql, NewBuildings.xml, civilization SQL files, Authority.sql, Autocracy.sql, and Teocalli belief localization. No other direct belief supply source was identified in the inspected source; a loaded database audit remains outstanding.

Manual city and global modifiers remain available as additional adjustments. When loading old projects, exact unedited preset trajectories are regenerated with named common building schedules; changed/edited trajectories retain their old aggregate bonuses, start with named toggles off, and unknown coastal flags default to inland. A legacy notice warns about double counting. Presets now assume universal common building coverage, so old numerical trajectories may change intentionally. The old baseline formula is unchanged. Named toggles are shared between scenarios; per-proposal building coefficients and separate naval supply are not yet implemented.

## v0.4: default schedules and reusable player presets

All scenarios share the same default infrastructure trajectory. Common unlocks (pinned upstream `BuildingChanges.sql`, `TechFlavorSweeps.sql` and `TechChanges.sql`): Barracks / Military Strategy in Ancient (midpoint, turn 28 on the 400-turn timeline); Lighthouse / Sailing in Classical; Armory / Steel, Stable / Chivalry and Harbor / Compass in Medieval; Seaport / Steam Power and Military Academy / Military Science in Industrial. Buildings after Ancient are enabled at the start of their unlock era; individual technologies and construction times are not simulated. New default cities alternate coastal/inland, capital coastal, giving ceil(city count/2) coastal cities. No wonders (including Heroic Epic), faith or unique buildings are enabled by default. Authority picks Dominance mid-Classical (turn 80) and, assuming an Autocracy path, United Front at Atomic (turn 305); these are synthetic policy choices, not unlock-date guarantees. Exact unedited v0.3 presets are migrated; edited schedules are retained. The calculation formula and proposal rules are unchanged.

Save up to 30 named custom player presets in the project using the selected player's entire timeline, traits, handicap, coastal flags and toggles. The preset can be applied to an existing player or added as a new player. Applying a built-in retains the existing AI/handicap selection; applying a saved preset restores its saved AI/handicap settings while retaining the existing name and color. The templates are copied when applied, not live-linked. Same-name saves ask before replacing. Project JSON export includes saved presets, browser storage persists them with the project, and Reset retains them. If a saved template is applied under a different game length or technology denominator, checkpoint turns and tech counts are scaled proportionally (colliding checkpoints take the later snapshot). No cloud syncing is provided.

## v0.4.1: infrastructure and Tradition corrections

Heroic Epic (+3 flat, once in the capital) is enabled for every default player from Classical (Iron Working); Royal Guardhouse (+25 percentage points of local population supply rate, granted by Tradition's Justice policy) is enabled for Tradition from Classical. These are era-based acquisition assumptions. Stable remains selectable but is no longer automatic. Motherland Calls (+50 percentage points local population supply rate) remains optional; both it and Royal Guardhouse resolve only to the capital approximation, and their rates stack additively. The city table displays the named local population rate, before reductions. Stock v0.3/v0.4 trajectories update automatically; edited timelines and stored custom presets retain their values. No formula or scenario rule changes.
