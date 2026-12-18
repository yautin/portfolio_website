import { Component, useEffect } from "react";
import { Link } from "react-router";
import { usePageTransition } from "../components/pageTransitionContext";

function Unavailable() {
  const { portalReveal } = usePageTransition();
  useEffect(() => { portalReveal?.(); }, [portalReveal]);
  return (
    <main className="arcade-entry">
      <div role="alert">
        <h1>The arcade couldn’t open</h1>
        <p>Check your connection and reload the page to try again.</p>
        <button onClick={() => window.location.reload()}>Reload page</button>
        <Link to="/">Back to Marco Ng</Link>
      </div>
    </main>
  );
}

// Covers the split /fun route itself, including a stale chunk after a site
// update. A rejected import can stay cached until a full document reload.
class CatchImport extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Unavailable /> : this.props.children; }
}

export default function ArcadeBoundary({ children }) {
  return <CatchImport>{children}</CatchImport>;
}
