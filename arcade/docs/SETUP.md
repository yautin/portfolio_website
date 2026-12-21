# Local production

Use Node 22.23 or newer with the project's npm lock, Chrome and Playwright. Run npm ci from a clean checkout. The runtime is built by Vite. Run npm run dev on loopback. The web build requires no Blender installation, cloud credentials or API key for guest sessions.

## Authoring workstation

- Branch feature/arcade starts at 7f00ae5. The existing medical site is the regression baseline. Never pop the archived redesign stash into this branch.
- On this Mac the local sibling folder Arcade-Studio separates working files from game distribution. Use After-Midnight/Blender for .blend masters, Last-Lantern/Illustration for painted sources, each game's Audio-Masters for lossless sources, and Captures and Logs for reports. Copy masters to a second volume before housekeeping. No external volume was mounted at setup.
- Local Blender 5.2 LTS can be invoked as /Applications/Blender.app/Contents/MacOS/Blender with --background --factory-startup. The MCP package was upgraded from 2.6.6 to 2.6.7. The on-disk add-on declares 2.9. A live session needs a restart of both endpoints to load it. Avoid closing an artist's unsaved scene.
- Use Game Studio (openai-curated b81fd9eb) from Codex. The five focused reviews in .agents/skills complement it. The directory includes the checklist for each discipline. A separate image or music service is optional. No paid credits are needed.
- The sibling Tools workspace contains local npm development tooling. To rebuild it, run npm install --save-exact @gltf-transform/cli@4.5.1 @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 spectorjs@0.9.33 there. Use ffmpeg for audio and video, cwebp for imagery. Leave the global environment unchanged.
- Sage 0.16.0 currently supplies Claude-specific MCP hook names and timing input. Check a compatible Codex package before changing it. Do not bypass the guard, patch its installed code or trust a modified hook automatically. This does not prevent local development.

## Verification

Run the Node suite, application and arcade TypeScript checks, repository lint excluding ignored context, then the browser suites. Keep synthetic private fixtures outside the served tree. Record platform, build, quality, view size and frame statistics beside captures. Authenticate only against local fixtures during testing.

## Local release checks

Build with `npm run build`. Start `node arcade/tools/preview.mjs` to serve the static output on 127.0.0.1:4212 using the public headers from vercel.json. Set ARCADE_PORT to override it. This preview intentionally excludes private routes and server functions.

For the browser lab, the sibling Tools workspace has axe-core 4.14.1 and Deno 2.9.9. Use `node arcade/tools/browser-check.mjs chrome --capture --axe` to inspect the racing ticket, direct development routes, dialog states, previews, playing, pause and return. Use `--mobile` for the touch profile. Run without `--axe` for the CSP-only smoke pass. Replace chrome with webkit or firefox after installing the matching Playwright browser. This workstation has WebKit in the Playwright cache and Firefox under `PLAYWRIGHT_BROWSERS_PATH="$PWD/../Arcade-Studio/Tools/browsers"`. The worker writes under the sibling Captures and Logs folders. Override ARCADE_STUDIO for a different root or ARCADE_TAKE for a run label. The script rejects non-loopback requests.

For the race and foyer checks only, use `ARCADE_PORT=4250 npm run arcade:preview` and run `ARCADE_PORT=4250 npm run arcade:check -- chrome --race-only --axe` in another terminal. The default release preview uses the same redirects and headers as the site configuration. Check `/fun/crownpaw-grand-prix` and the legacy `/fun/long-dog-grand-prix` link. Do not rename the game ID in storage.

Check all three modes and their saved results with `ARCADE_PORT=4250 npm run arcade:campaign -- --race-only --quick --review`. For timing, run each unaccelerated [course benchmark](QA/ENAMEL.md#reproduction) on its own. Keep the preview running for both commands.

Use `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` for the host and public controls. The mobile multitouch test uses Chrome DevTools touch events. Keyboard fullscreen testing uses the desktop profile. These are deliberately separate cases.
