import { Sheet } from "../../arcade/packages/ui/Settings";
import { Icon } from "../../arcade/packages/ui/Icons";
import { FLAGS } from "../config/flags";
import Archive from "./Archive";
import "./account.css";

function Token() {
  return (
    <svg className="af-token" viewBox="0 0 76 70" aria-hidden="true">
      <defs>
        <linearGradient id="af-rim" x1="15%" y1="8%" x2="85%" y2="92%">
          <stop stopColor="#fff9c7"/><stop offset=".32" stopColor="#ffdb79"/>
          <stop offset=".65" stopColor="#ec8d27"/><stop offset="1" stopColor="#ffde87"/>
        </linearGradient>
        <path id="af-heart" d="M25 25h8v4h8v-4h8v4h4v12h-4v4h-4v4h-4v4h-8v-4h-4v-4h-4v-4h-4V29h4Z"/>
      </defs>
      <g transform="rotate(-11 37 35)">
        <circle cx="37" cy="38" r="29" fill="#a4551d" stroke="#3e2115" strokeWidth="2"/>
        <path d="M17 53v5m8-2v7m8-6v9m8-9v9m8-11v8m8-10v5" stroke="#ef9037" strokeWidth="3"/>
        <circle cx="37" cy="33" r="28.5" fill="url(#af-rim)" stroke="#fff0a8"/>
        <circle cx="37" cy="33" r="22.5" fill="#ae5819" stroke="#ffea9e" strokeWidth="1.5"/>
        <circle cx="37" cy="34.5" r="21" fill="url(#af-rim)"/>
        <use href="#af-heart" y="-2" fill="#ffedb2"/>
        <use href="#af-heart" y="-4" fill="#57281b"/>
      </g>
      <path fill="#fff5c8" d="m65 2 2.5 7.5L75 12l-7.5 2.5L65 22l-2.5-7.5L55 12l7.5-2.5ZM8 47l1.8 5.2L15 54l-5.2 1.8L8 61l-1.8-5.2L1 54l5.2-1.8Z"/>
    </svg>
  );
}

export default function Rewards({ auth, close, signIn }) {
  const user = auth.session?.user.id;
  return (
    <Sheet title="Rewards" close={close}>
      {!auth.ready ? <p role="status">Checking account…</p> : (
        <div className="af-purse" data-guest={!user && FLAGS.accounts.enabled}>
          <div className="af-currency">
            <Token />
            <div>
              <strong>$CULT</strong>
              <p>Only past saves from Immune Defense and Microwell qualify.</p>
            </div>
          </div>
          <Archive key={user || "guest"} user={user} getAccessToken={auth.getAccessToken} walletOnly />
          {!user && (FLAGS.accounts.enabled
            ? <button type="button" className="ar-secondary" onClick={signIn}><Icon name="profile" size={17}/>Sign in</button>
            : <p className="ar-help">Account sign-in is unavailable on this site.</p>)}
        </div>
      )}
    </Sheet>
  );
}
