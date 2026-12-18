import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { supportUrl } from "../constants";
import { usePageTransition } from "../components/pageTransitionContext";
import AuthCard from "./AuthCard";
import BabyKinesin from "./BabyKinesin";
import { useSession } from "./hooks/useSession";
import "../../arcade/packages/ui/common.css";
import Foyer from "../../arcade/apps/foyer/Foyer";
import { feature, titles } from "../../arcade/apps/foyer/programme";
import { Game } from "../../arcade/packages/ui/Game";
import { Sheet } from "../../arcade/packages/ui/Settings";
import { readSettings, storeSettings } from "../../arcade/packages/platform/settings";
import { guest, readBook, record, storeBook } from "../../arcade/packages/platform/book";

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

function Arcade({ game, session, profile }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [prefs, change] = useState(readSettings);
  const [books, update] = useState(() =>
    Object.fromEntries(titles.map(({ id }) => [id, readBook(id, profile)])));
  const [account, open] = useState(false);
  const main = useArcadeRoute(game);
  const setPrefs = next => { change(next); storeSettings(next); };
  const save = (n, result) => {
    const book = record(books[game.id], n, result);
    update({ ...books, [game.id]: book });
    storeBook(game.id, profile, book);
  };
  const back = () => state?.foyer ? navigate(-1) : navigate("/fun", { replace: true });

  return (
    <main ref={main} tabIndex={-1} className={"arcade" + (prefs.reduce ? " is-still" : "")}>
      {game ? (
        <Game key={game.id} game={game} book={books[game.id]} profile={profile}
          save={save} prefs={prefs} setPrefs={setPrefs} back={back} />
      ) : (
        <>
          <Foyer books={books} signedIn={!!session} account={() => open(true)}
            prefs={prefs} setPrefs={setPrefs} support={supportUrl} extra={!prefs.reduce && <BabyKinesin />} />
          {account && <Sheet title="Account" close={() => open(false)}><AuthCard session={session} /></Sheet>}
        </>
      )}
    </main>
  );
}

export default function FunPage() {
  const { game: id } = useParams();
  const game = feature(id);
  const { session } = useSession();
  const profile = session?.user.id || guest;
  if (id && !game) return <Navigate to="/fun" replace />;
  return <Arcade key={profile} game={game} profile={profile} session={session} />;
}
