# Double bill

## Local development preview

Chrome on Apple silicon, 18 December UTC. Visit /fun with no session. See the sibling Captures directory for hub-a, hub-b, hub-c, trailer-c and visit-am/lantern-c.

- First pass at 320, 375, 390, 430, 768, 1024, 1440 and 1920 CSS pixels. The two teaser posters, typefaces and programme loaded without pulling a video, Phaser, Three.js or wallet code. Hero and gameplay use separate assets.
- At 667 × 375, the second film was over two full screens below the first. Switched short landscape layouts to two columns. Verified 568 × 320, 667 × 375 and 844 × 390. Tightened 1080 × 605 and 1280 × 720 so all primary actions fit. Lifted the light and rear lamps clear of the titles on landscape phones and raised 320px genre text to 11px.
- A keyboard test found focus returning to the body after Escape. Native dialogs now close during layout cleanup, before removal. Closing Settings, both previews, Credits and Account restores focus on the triggering control. Returning from Chapters focuses the previous poster on a 390px screen.
- Native video controls, default muted, English sound captions, play link and page-visibility pause. Trailers have no voice-over. Trigger a load failure by blocking preview.mp4. The play link remains available.

## Capture recipe

With Vite running on port 4196, run `node arcade/tools/movie.mjs after-midnight` or `node arcade/tools/movie.mjs last-lantern`. ARCADE_BASE overrides the local origin. The script renders original game sequences through Playwright and pipes them to FFmpeg. Audio is the in-game Web Audio score played across the edit with effects bounced per shot. Recheck the English captions after changing cuts. Distribution masters are 1152 × 648, 30 FPS AVC with stereo AAC, with a 14.47 s driving cut and a 13.93 s lantern cut. Rebuild the asset register after changing exports.
