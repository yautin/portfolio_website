import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { supportUrl } from "../constants";
import { usePageTransition } from "../components/pageTransitionContext";
import "../../arcade/packages/ui/common.css";
import Account from "./Account";
import { useLibrary } from "./hooks/useLibrary";
import BabyKinesin from "./BabyKinesin";
import { useSession } from "./hooks/useSession";
import Foyer from "../../arcade/apps/foyer/Foyer";
import { feature } from "../../arcade/apps/foyer/programme";
import { Game } from "../../arcade/packages/ui/Game";
import { readSettings, storeSettings } from "../../arcade/packages/platform/settings";
import { guest } from "../../arcade/packages/platform/book";

function useArcadeRoute(game) {
  const main = useRef(null);
  const lastGame = useRef();
  const { portalReveal } = usePageTransition();

  // The portal lives outside the route, so its reveal must outlive this page.
  useEffect(() => {
    portalReveal?.();
  }, [portalReveal]);

  useLayoutEffect(() => {
    const pageTitle = document.title;
    const tag = document.querySelector('meta[name="description"]');
    const canonical = document.querySelector('link[rel="canonical"]');
    const description = tag?.content;
    const href = canonical?.href;
    document.title = (game?.title || "For fun") + " — Marco Ng";
    if (tag) tag.content = game?.description || "Play After Midnight and The Last Lantern, two original browser games from Marco Ng.";
    if (canonical) canonical.href = "https://marco-ng.com/fun" + (game ? "/" + game.id : "");

    const from = !game && lastGame.current;
    const link = from && main.current?.querySelector('a[href="/fun/' + from + '"]');
    if (link) {
      link.focus({ preventScroll: true });
      link.closest("article")?.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
    lastGame.current = game?.id;
    return () => {
      document.title = pageTitle;
      if (tag) tag.content = description;
      if (canonical) canonical.href = href;
    };
  }, [game]);
  return main;
}


function Arcade({ game, auth, profile, account, open }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [prefs, change] = useState(readSettings);
  const saves = useLibrary(profile);
  const { books, library } = saves;
  const main = useArcadeRoute(game);
  const setPrefs = next => { change(next); storeSettings(next); };
  const back = () => state?.foyer ? navigate(-1) : navigate("/fun", { replace: true });
  const close = () => { open(false); auth.dismissRecovery(); };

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
          <Foyer books={books} signedIn={!!auth.session} account={() => open(true)}
            prefs={prefs} setPrefs={setPrefs} support={supportUrl} extra={!prefs.reduce && <BabyKinesin />} />
          {(account || auth.recovery) && <Account auth={auth} saves={saves} close={close} />}
        </>
      )}
    </main>
  );
}

export default function FunPage() {
  const { game: id } = useParams();
  const game = feature(id);
  const auth = useSession();
  const [account, open] = useState(false);
  const profile = auth.session?.user.id || guest;
  if (id && !game) return <Navigate to="/fun" replace />;
  return <Arcade key={profile} game={game} profile={profile} auth={auth} account={account} open={open} />;
}
