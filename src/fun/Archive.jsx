import { lazy, Suspense, useEffect, useState } from "react";
import { archive, deviceHistory, missingHistory, originals } from "./legacy";
import { supabase } from "./supabaseClient";
import { FLAGS } from "../config/flags";

const WalletMount = lazy(() => import("../web3/WalletMount"));
const rewards = FLAGS.rewards.enabled;

async function readHistory(user, signal) {
  const saves = await supabase.from("game_saves")
    .select("game_id,save_data").eq("user_id", user).in("game_id", originals)
    .abortSignal(signal);
  if (saves.error) throw saves.error;
  const records = Object.fromEntries(saves.data.map(row => [row.game_id, row.save_data]));
  if (!rewards) return { records };
  const ledger = await supabase.from("token_rewards")
    .select("game,level,status").eq("user_id", user).in("game", originals)
    .abortSignal(signal);
  return { records, ledger: ledger.data ?? [], unavailable: !!ledger.error };
}

function Summary({ history }) {
  const { level, stars, times, wins } = history;
  return (
    <dl className="af-stats">
      <div><dt>Immune Defense</dt><dd>Level {level} of 15 · {stars} stars</dd></div>
      <div>
        <dt>Microwell</dt>
        <dd>{times.length} of 3 chips · {wins} {wins === 1 ? "win" : "wins"}</dd>
        {times.map(({ mode, ms }) => (
          <dd className="af-time" key={mode}>{mode} <span>{(ms / 1000).toFixed(2)} s</span></dd>
        ))}
      </div>
    </dl>
  );
}

export default function Archive({ user, getAccessToken }) {
  const [device] = useState(deviceHistory);
  const [view, setView] = useState(() => user ? null : { records: device });
  const [local, include] = useState(false);
  const [wallet, showWallet] = useState(false);
  const [tick, refresh] = useState(0);
  const retry = () => { setView(null); refresh(n => n + 1); };
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const { signal } = controller;
    readHistory(user, signal).then(
      info => { if (!signal.aborted) setView(info); },
      () => { if (!signal.aborted) setView({ failed: true }); }
    );
    return () => controller.abort();
  }, [user, tick]);

  if (!view) return <p role="status">Reading your earlier games…</p>;
  if (view.failed) return (
    <>
      <p role="alert">Couldn’t load your game history. Your records haven’t changed.</p>
      <button className="ar-text" onClick={retry}>Try again</button>
    </>
  );
  const extras = missingHistory(view.records, device);
  const added = archive(extras);
  const history = archive(local ? { ...view.records, ...extras } : view.records, view.ledger);
  const hasExtra = user && (added.claimable.length || added.wins || added.stars);
  return (
    <div className="af-archive">
      <p className="ar-kicker">{user ? "Account history" : "Device history"}</p>
      <p className="ar-help">Records from the original two games. These games have retired.</p>
      <Summary history={history} />
      {!!hasExtra && (
        <label className="ar-setting">
          <span>Include my earlier device records
            <small>Only turn this on if these are your own games. This browser’s old saves were shared by everyone on the device.</small>
          </span>
          <input type="checkbox" role="switch" checked={local} onChange={e => include(e.target.checked)} />
        </label>
      )}
      {rewards && (view.unavailable ? (
        <>
          <p role="alert">Reward history is unavailable. Try again before claiming.</p>
          <button className="ar-text" onClick={retry}>Try again</button>
        </>
      ) : (
        <>
          <p className="ar-help">Only the original games earn $CULT. {user
            ? history.settled + " claimed or submitted · " + history.claimable.length + " available"
            : "Sign in to check for unclaimed rewards."}</p>
          {wallet ? (
            <Suspense fallback={<p role="status">Opening rewards wallet…</p>}>
              <WalletMount isSignedIn={!!user} claimable={user ? history.claimable : []}
                getAccessToken={getAccessToken} onClaimed={() => refresh(n => n + 1)} />
            </Suspense>
          ) : <button className="ar-secondary" onClick={() => showWallet(true)}>Rewards wallet</button>}
        </>
      ))}
    </div>
  );
}
