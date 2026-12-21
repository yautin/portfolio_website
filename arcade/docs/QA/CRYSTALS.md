# Crystal pickups · CROWN-013

21 December 2026 · [View the crystal, shatter and item relay](http://127.0.0.1:4239/kingdom/encore/#crystals) · [Prizes and rules](DELIVERY.md)

A rainbow crystal marks a possible pickup. It floats above a tinted pool of light on the road. The pearl question mark with its dark rim faces the rider through the cut shell. The geometry and fragment motion are original. No external pickup art or particle textures are required.

## Three camera checks

1. **From the grid.** A round silhouette and an emblem were hard to distinguish at speed. Cut the shell into 24 facets with separate normals and narrow bevels. Checked the sign at race distance and at phone size as the camera passes on both sides.
2. **At the apex.** Turning the whole sign with the body made it disappear edge-on. Gave the core its own view-facing projection. The moving light and contact shadow share one stamp aligned to the banked road. Checked racing, stills and seeking through the same bank.
3. **On contact.** Replaced the instant disappearance with 24 coloured slivers and 14 glints from a reusable effect pool. The burst lives for at most 0.53 seconds. Reduced motion freezes the hover and limits the smaller break to 0.162 seconds. No full-screen effect covers the next bend. A single hit removes only its own crystal.

The [controller recording](http://127.0.0.1:4239/kingdom/encore/relay.mp4) shows a Rocket at tick 371 settling at 407. Triple Rocket arrives in reserve at 677 and settles at 713. At 755 it moves to the primary slot. Three presses spend its charges at 863, 929 and 993. This run illustrates the handoff and predates the final projectile tuning.

## Evidence

Run `npm run arcade:test` for the orb, cargo and reel checks. Time Trial has no pickups. Tests cover the two neighbours, a full pair of slots, independent reels, stable replay, paused motion and disposal. The sources retain the historic filenames `orb.ts` and `shatter.ts`. Private close-ups and contact sequences are in `overture/crystals/`. See `overture/render/hud/capture.json` for the live input trace. [Full review](CROWNPAW-REVIEW.md).
