# Risk log

| Hazard | Response | Trigger |
|---|---|---|
| Storage exhaustion | Render into a bounded staging area. Archive editable masters off-device, keep compressed proof. | Check free space before renders. Stop bulk capture below 5 GiB. |
| Shader or audio stalls | Warm the first frame before countdown. Stream future content at boundaries. | Capture a cold start and the worst repeated frame. |
| Motion discomfort | Stable horizon, optional shake and speed effects, pause on focus loss | Inspect rapid reversals and landings. |
| Silent playback | Resume the audio context on player intent, reschedule loops on resume | Test muted entry, tab hiding and mobile interruption. |
| Loss of prior progress | Separate IDs and user namespaces. Verify old fixtures and unclaimed rewards. | Any cross-user access or destructive write blocks release. |
| Unavailable services | Guest play must work without auth, wallet, cloud, third-party assets or a network after load | Test offline after preload. |
| Unreliable artistic assessment | External testers and device evidence required for sign-off | Mark unverified reviews pending. |
| Policy and asset delivery | Exercise the actual response headers with decoders and workers | A failed load must provide retry or a supported fallback. |
