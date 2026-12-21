import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { supportUrl } from "../constants";
import { usePageTransition } from "../components/pageTransitionContext";
import "../../arcade/packages/ui/common.css";
import Account from "./Account";
import BabyKinesin from "./BabyKinesin";
import Rewards from "./Rewards";
import { FLAGS } from "../config/flags";
import { useLibrary } from "./hooks/useLibrary";
import { useSession } from "./hooks/useSession";
import Foyer from "../../arcade/apps/foyer/Foyer";
import { feature } from "../../arcade/apps/foyer/programme";
import { Game } from "../../arcade/packages/ui/Game";
import { readSettings, storeSettings } from "../../arcade/packages/platform/settings";
import { guest } from "../../arcade/packages/platform/book";
import { entry } from "../../arcade/packages/platform/catalogue";

function useArcadeRoute(game) {
  const main = useRef(null);
  const lastGame = useRef();
  const { portalReveal } = usePageTransition();

  // The portal lives outside the route, so its reveal must outlive this page.
  useEffect(() => {
    portalReveal?.();
  }, [portalReveal]);

  useLayoutEffect(() => {
    // A direct game link arrives with the right server-rendered head.
    // Its data-home values restore the portfolio on client navigation.
    const page = entry(game?.id);
    const restore = [];
    function setTag(selector, key, value) {
      const el = document.querySelector(selector);
      if (!el) return;
      const previous = el.dataset.home ?? el[key];
      restore.push(() => { el[key] = previous; });
      el[key] = value;
    }
    setTag("title", "textContent", page.title);
    setTag('link[rel="canonical"]', "href", page.url);
    setTag('meta[name="theme-color"]', "content", "#0f0e12");
    for (const [key, value] of Object.entries(page.tags)) {
      const attribute = key.startsWith("og:") ? "property" : "name";
      setTag('meta[' + attribute + '="' + key + '"]', "content", value);
    }

    const from = !game && lastGame.current;
    const poster = from && main.current?.querySelector('article[aria-labelledby="' + from + '"]');
    if (poster) {
      (poster.querySelector(".af-play") ?? poster).focus({ preventScroll: true });
      poster.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
    lastGame.current = game?.id;
    return () => { restore.forEach(reset => reset()); };
  }, [game]);
  return main;
}


function Arcade({ game, auth, profile, panel, open }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [prefs, change] = useState(readSettings);
  const saves = useLibrary(profile);
  const { books, library } = saves;
  const main = useArcadeRoute(game);
  // Switching profiles remounts the foyer and replaces the button a native
  // dialog would normally restore focus to.
  const previousPanel = useRef(null);
  useLayoutEffect(() => {
    if (previousPanel.current && !panel && !auth.recovery && !game) {
      const selector = previousPanel.current === "account" ? ".af-account" : ".af-rewards";
      main.current?.querySelector(selector)?.focus({ preventScroll: true });
    }
    previousPanel.current = panel;
  }, [panel, auth.recovery, game, main]);

  const setPrefs = next => { change(next); storeSettings(next); };
  const back = () => state?.foyer ? navigate(-1) : navigate("/fun", { replace: true });
  const close = () => { open(null); auth.dismissRecovery(); };

  return (
    <main ref={main} tabIndex={-1} className={"arcade" + (prefs.reduce ? " is-still" : "")}>
      {game ? (
        !auth.ready ? <p role="status" className="ar-wait">Opening {game.title}…</p> :
        <Game key={game.id + ":" + (books[game.id].reset || 0)}
          game={game} book={books[game.id]} profile={profile} back={back}
          save={(n, result) => library.save(game.id, n, result)}
          prefs={prefs} setPrefs={setPrefs} />
      ) : (
        <>
          <Foyer books={books} signedIn={!!auth.session} account={() => open("account")}
            mascot={!prefs.reduce && <BabyKinesin />}
            rewards={FLAGS.rewards.enabled ? () => open("rewards") : undefined}
            prefs={prefs} setPrefs={setPrefs} support={supportUrl} />
          {auth.recovery || panel === "account" || panel === "login" ? (
            <Account auth={auth} saves={saves} close={close}
              initial={panel === "login" ? "login" : "progress"} />
          ) : panel === "rewards" && FLAGS.rewards.enabled && (
            <Rewards auth={auth} close={close} signIn={() => open("login")} />
          )}
        </>
      )}
    </main>
  );
}

export default function FunPage() {
  const { game: id } = useParams();
  const { search, hash, state } = useLocation();
  const game = feature(id);
  const auth = useSession();
  const [panel, open] = useState(null);
  const profile = auth.session?.user.id || guest;
  if (id && !game) return <Navigate to="/fun" replace />;
  if (game && entry(game.id).path !== "/fun/" + id) {
    return <Navigate to={{ pathname: entry(game.id).path, search, hash }} state={state} replace />;
  }
  // A guest opening Sign in from the chest should land back on their ledger.
  const view = panel === "login" && auth.session ? "rewards" : panel;
  return <Arcade key={profile} game={game} profile={profile} auth={auth} panel={view} open={open} />;
}
