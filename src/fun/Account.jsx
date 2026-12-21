import { useRef, useState } from "react";
import { Sheet } from "../../arcade/packages/ui/Settings";
import { Icon } from "../../arcade/packages/ui/Icons";
import { titles } from "../../arcade/apps/foyer/programme";
import { completed, stars } from "../../arcade/packages/platform/book";
import { localModes } from "../../arcade/packages/long-dog-grand-prix/crown/records";
import { FLAGS } from "../config/flags";
import Archive from "./Archive";
import AuthCard from "./AuthCard";
import "./account.css";

function SaveStatus({ sync, volatile, library }) {
  const message = {
    local: "Guest progress stays on this device.",
    checking: "Checking your cloud saves…",
    synced: "Classic circuits and Lantern stages are synced to your account.",
    offline: "Couldn’t sync. We’ll try again when you reconnect.",
  };
  return (
    <>
      <p className="ar-help" role="status">
        {volatile
          ? sync === "synced"
            ? "Cloud saves are synced. This browser can’t store local results. Keep this page open to keep them."
            : "This browser can’t store progress. Keep the page open to keep your results."
          : message[sync]}
      </p>
      {sync === "offline" && <button className="ar-text" onClick={library.sync}><Icon name="retry" size={16}/>Retry sync</button>}
    </>
  );
}

function Progress({ saves, session, signIn, finish }) {
  const { library, books } = saves;
  const [confirmation, confirm] = useState(null);
  const [notice, announce] = useState("");
  const imports = session ? library.guestRecords() : [];
  const change = (game, reset) => { announce(""); confirm({ game, reset }); };
  function apply() {
    const { game, reset } = confirmation;
    if (reset) void library.reset(game.id);
    else void library.importGuest(game.id);
    announce(reset ? game.title + " progress reset." : "Guest results copied to " + game.title + ".");
    confirm(null);
    finish();
  }

  if (confirmation) {
    const { game, reset } = confirmation;
    const cells = game.id === "cell-sentinels";
    const subject = session ? "your account" : "this device";
    return (
      <div className="af-confirm">
        <h3>{reset ? "Reset " + game.title + "?" : "Copy guest results?"}</h3>
        <p>{cells
          ? reset
            ? "This removes the Cell Sentinels result for this player on this device."
            : "Copy the best guest result to this profile on this device. The guest result stays here too."
          : reset
          ? "This permanently removes " + game.title + " progress and unlocks from " + subject + "."
          : "Add the best results for " + game.title + " from this device to your account. The guest copy will stay here."}</p>
        {game.id === "long-dog-grand-prix" && <p>{reset
          ? "This also clears your Crownpaw times and personal ghosts on this device."
          : "Only Classic results are copied. Crownpaw times and ghosts stay with the guest player."}</p>}
        <div className="ar-sheet-bottom">
          <button className="ar-text" autoFocus onClick={() => { confirm(null); finish(); }}>Cancel</button>
          <button className={"ar-primary" + (reset ? " af-erase" : "")} onClick={apply}>
            {reset ? "Reset progress" : "Copy results"}
          </button>
        </div>
      </div>
    );
  }
  return (
    <>
      <p className="ar-kicker">{session ? "My games" : "Guest player"}</p>
      <SaveStatus {...saves} />
      <div className="af-books">
        {titles.map(game => {
          const book = books[game.id];
          const total = completed(book);
          const copy = imports.includes(game.id);
          const racer = game.id === "long-dog-grand-prix";
          const cells = game.id === "cell-sentinels";
          const modes = racer ? localModes(library.profile, book.reset) : [];
          const canReset = total > 0 || modes.length > 0;
          return (
            <div key={game.id} className="af-record">
              <img width="61" height="84" alt="" src={"/arcade/" + game.id + "/cover.webp"} />
              <div>
                <h3>{game.title}</h3>
                <p className="af-log">
                  {racer && "Classic · "}{total} / {game.levels.length} {cells ? "map · Local" : racer ? "circuits" : "stages"}
                  <span><Icon name="medal" size={14} /> {stars(book)} {stars(book) === 1 ? "star" : "stars"}</span>
                </p>
                {modes.length > 0 && <p className="af-log">Crownpaw · {modes.join(", ")} · Local</p>}
                {(canReset || copy) && <div className="af-log-links">
                  {copy && <button className="ar-text" aria-label={"Copy guest results for " + game.title}
                    onClick={() => change(game, false)}>Copy guest results</button>}
                  {canReset && <button className="ar-text" aria-label={"Reset " + game.title}
                    onClick={() => change(game, true)}>Reset</button>}
                </div>}
              </div>
            </div>
          );
        })}
      </div>
      {notice && <p className="af-message" role="status">{notice}</p>}
      {session && <p className="ar-help">Cell Sentinels results, Crownpaw times, ghosts and settings stay on this device.</p>}
      {!session && FLAGS.accounts.enabled &&
        <button className="ar-primary af-sync" onClick={signIn}>Sign in to sync <Icon name="next" size={17}/></button>}
    </>
  );
}

export default function Account({ auth, saves, close, initial = "progress" }) {
  const [view, show] = useState(initial);
  const navigation = useRef(null);
  const select = id => {
    show(id);
    navigation.current?.querySelector('[data-view="' + id + '"]')?.focus();
  };
  const { session, getAccessToken, recovery } = auth;
  if (recovery && session) return (
    <Sheet title="Set a new password" close={close}>
      <AuthCard session={session} recovery done={close} />
    </Sheet>
  );
  const tabs = { progress: "Progress", ...(FLAGS.accounts.enabled && { login: session ? "Profile" : "Sign in" }), history: "History" };
  return (
    <Sheet title="Account" close={close}>
      <div ref={navigation} className="ar-tabs" role="group" aria-label="Account options">
        {Object.entries(tabs).map(([id, label]) => (
          <button key={id} data-view={id} aria-pressed={view === id} onClick={() => show(id)}>{label}</button>
        ))}
      </div>
      {!auth.ready ? <p role="status">Checking account…</p> :
        view === "progress" ? <Progress saves={saves} session={session} signIn={() => select("login")} finish={() => select("progress")} /> :
        view === "history" ? <Archive user={session?.user.id} getAccessToken={getAccessToken} /> :
        <AuthCard session={session} />}
    </Sheet>
  );
}
