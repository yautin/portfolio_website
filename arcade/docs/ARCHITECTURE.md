# Runtime boundaries

Enter through /fun or a title's direct route. The hub holds no simulation, engine, music or wallet state until needed. React owns page lifecycle and focus. A platform host binds a single surface to a game module. A failed or abandoned mount releases any resources it acquired.

The common lifecycle covers asynchronous mount and start, resize, pause, resume, independent audio settings, save and restore, and teardown. Drivers transform semantic input into fixed-time state. A renderer samples that state. Menus run on accessible HTML. Use a neutral wall clock for pausing and a musical clock for quantized audio.

Use game IDs `long-dog-grand-prix`, `last-lantern` and `cell-sentinels`. The retired after-midnight namespace and midnight-garage database stay untouched. A compact versioned record holds progression, best results and unlocks. Replays remain local. Existing Supabase game_saves rows key by user and game and limit save_data to below 16 KiB. Never let a late account request overwrite another user's local data.

## Public routes and private records

The portfolio footer enters `/fun`. Only the Crownpaw Grand Prix poster provides a play link. The other two posters are labelled In progress. Their direct routes stay available for development. Returning focus lands on the ticket or, for a title without a launch action, on its article.

The platform catalogue maps the saved game ID `long-dog-grand-prix` to the public slug `crownpaw-grand-prix`. The preview and Vercel redirect old links permanently. React replaces the old path with the canonical one when a history fallback serves the app. Both paths keep the query and fragment. The entry filename and asset directory use the stable ID. The share image, sitemap, title and canonical metadata use the public name.

The Rewards chest and Account → History share the eligibility and wallet component. The chest requests the wallet only on opening. History requires a separate click. Visibility follows the existing configuration flag. Clients never generate new arcade entitlements.

## Cell Sentinels

The foyer imports the [metadata](../packages/cell-sentinels/meta.ts) and the poster. The direct entry at `/fun/cell-sentinels` loads the game and [controls](../apps/cell-sentinels/Board.tsx) on demand. The shared Engine owns focus, pause, audio, rendering, quality and the fixed 60 Hz clock. At 2× the session advances two ordered simulation steps per tick. The React inspector subscribes to decisions and changes to visible values.

The [catalogue](../packages/cell-sentinels/content.ts) supplies all 150 prices and resolves build tuples. [Battle](../packages/cell-sentinels/commands.ts) validates queued commands and owns planning history and the launch snapshot. The same [geometry](../packages/cell-sentinels/geometry.ts) drives the tissue painting, footprints, enemies, coverage and pointer projection. A single Three.js context renders articulated rigs and inspector portraits. The board uses a cached terrain canvas, underlays, actors and foreground effects.

Capillary Crossing has one level. A victory records level 0 once in the current profile’s book. Planning history and retries live only in memory. Remote synchronization iterates `cloudGameIds`, which contains only `last-lantern`. The local title adds no database schema, claim or legacy record conversion. [Verification and replay instructions](QA/CELL-SENTINELS.md)

## Crownpaw Grand Prix

The [Crownpaw Kingdom](Long-Dog-Grand-Prix/CROWNPAW.md) title film opens at `/fun/crownpaw-grand-prix`. The sequence lives in React. Course preview cards remain outside the level catalogue. The driver and kart steps share a lazy 3D stage. The full track loads at Race now. The fixed simulation clock drives both item reels. [Runtime checks](QA/MARQUEE.md) cover the film, preview stage, local records and HUD. The retired `?classic` query has no effect. All race modes use the platform player with the same HUD and standings. Leaving the vehicle preview disposes of its renderer before the race enters play.

Crownpaw has one playable course. The three modes write profile-specific local bests under a separate course, rules and reset generation key. The local `crownpaw-kingdom` book holds the reset epoch. It inherits the previous shared generation until the first local reset, keeping existing Kingdom times available. Trial recordings are versioned and checked against the actual trial best. A storage failure may leave a session best without a ghost. The client leaves the retired cups, saved books and remote race rows alone. A confirmed game reset makes the profile's previous generation unavailable. The longer course uses `royal-2` for its own times and poses. The camera, kart and replay share the active fork. The height at the nearest point in plan view alone is ambiguous on the overpasses. See [local QA](QA/ENAMEL.md).

During a race, one captured pointer steers from the left half. Other pointers own separate action buttons. Only a deliberate release can spend a drift charge. Cancellation, a lost capture, a resize or an interruption clears the affected inputs. The race surface blocks selection, callouts and native dragging. Outside the game the portfolio keeps its normal browser behaviour.

## Retirement contract

Retire the old engines after both replacements work. Preserve access to already earned claims through separate adapters for immune-defense and microwell. Do not create a new Supabase reward schedule. Preserve existing minted records, login, optional support link, guest play and no-account fallback.

No new entry may reference the private gallery or prefetch its data. Service credentials stay outside browser code. Serve only optimized public assets. Support deep links through the existing HTML fallback. Validate the actual CSP in a local preview before delivery.
