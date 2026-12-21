# Save and account review

## Crownpaw integration · 21 December

The public `/fun/crownpaw-grand-prix` path still resolves to the game ID `long-dog-grand-prix`. Guest books, signed-in saves, reset generations, local Crownpaw times and time-trial recordings keep their established keys. The two in-progress titles retain their own books and direct development routes.

When configured, the treasure chest beside Account opens Rewards. Account → History remains an alternative that loads no wallet until explicitly requested. The device checkbox is off by default. A missing or failed ledger blocks claims. Opening a guest wallet does not grant a reward.

Run `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- arcade-rewards` with the local account fixture. It simulates no wallet, an injected wallet, competing extensions, a declined connection, retrying the connection, a failed wallet download and a synthetic token balance. The tests check both account and guest contexts. They perform no live signature or transaction.

## Scope

The guest and each Supabase user have a separate book per title. A result updates local state before any network I/O. Copying a guest result to a signed-in account requires choosing that title and confirming. Signing out on this browser restores guest play. Settings are device-wide. The host uses the existing game_saves primary key, row policies and updated_at trigger. The release needs no schema migration.

The client compares server timestamps for updates and relies on the existing unique constraint for new rows. A write conflict re-reads before trying again. Merges keep the fastest finish, largest score, largest star count, collected memories and fastest trial independently within a generation. An explicit reset starts a new generation. Local racing ghosts are namespaced by profile, title, generation and event. Older ghosts are pruned on reset. Gameplay continues in memory when private storage rejects writes. Check the account panel for sync and storage status.

If two devices independently reset the same game while both are offline, the greater generation timestamp wins. Device clocks influence the ordering. No game can tell which person owns an old global device record. An account without an original save can choose to include its missing records from this browser while viewing history. This choice does not copy them into cloud saves.

## Legacy boundary

The original facades at 7f00ae5 are the compatibility baseline. Immune Defense clamps its highest unlocked level to 1–15 and offers rewards for 1 through that number minus one. This means level 15 was never inferred from the capped progress key alone. The new read-only projection preserves this limit, even when level 15 has a recorded star result. Microwell offers one per named difficulty with a saved finish time. Repeat wins, scores and stars add no claims. A signed-in history view filters minted and submitted records to match the settlement states in claim-rewards. The wallet stays closed until explicitly selected. Both replacement game IDs return null under the unchanged edge function reward schedule.

## Evidence

- Run `npm run arcade:test`. Library and archive fixtures exercise simultaneous insert/update, reset during a pending cloud read, account switch during a slow read, quota failure, unknown future record versions, malformed saves, reconnect, selected import, ledger states and both reward ID boundaries. A full 12-stage record in the fixture is below 4 KiB against the 16 KiB table cap.
- Run `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- arcade-account`. The test server supplies a loopback-only account endpoint. The browser intercepts the HTTP requests and supplies a synthetic player, RLS-shaped records, conflicts and failures. No live external credentials. Chrome desktop and Pixel 7 emulation passed all three flows each, including a disabled wallet when the ledger fails and a lazy wallet load on intent.
- Spot check at 320 × 568 and 390 × 844. Confirm reset focuses Cancel, leaves the other game's scores intact and returns the right poster CTA. Phone auth fields use visible labels and 16px inputs.
- Deferred checks include real OAuth redirects, recovery email delivery, hosted policies, actual wallet connections, signatures and transactions. Do not exercise these as part of automated regression.
