import { useEffect, useRef, useState } from "react";
import { erc20Abi, formatUnits } from "viem";
import type { Address } from "viem";
import { useAccount, useConnect, useDisconnect, useReadContract, useSwitchChain } from "wagmi";
import { rewardConnector, EXPLORER, REWARD_CHAIN, TOKEN_ADDRESS, TOKEN_META } from "../config";
import { watchRewardToken } from "../watchAsset";
import { useBatchClaim } from "../hooks/useBatchClaim";
import MetaMaskFox from "./MetaMaskFox";
import type { RewardItem } from "../types";

const truncate = (a: Address) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// Base blocks are ~2s; poll a little slower than that, and give up well after a
// mint would normally have landed rather than hammering a public RPC forever.
const SETTLE_POLL_MS = 2_500;
const SETTLE_TIMEOUT_MS = 45_000;

export interface WalletPanelProps {
  isSignedIn: boolean;
  /** Levels the player has beaten but not yet minted (from FunPage). */
  claimable: RewardItem[];
  getAccessToken: () => Promise<string | null>;
  /** Called after a successful claim so FunPage can refresh the claimable set. */
  onClaimed: () => void;
}

// The chest and History let a player connect MetaMask, see the $CULT balance and
// batch-claim every beaten-but-unclaimed level in one tx.
export default function WalletPanel({ isSignedIn, claimable, getAccessToken, onClaimed }: WalletPanelProps) {
  const { address, isConnected, chainId, connector: active } = useAccount();
  const { connect, connectors, isPending, error: connectionError } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  // After a claim the new balance is NOT reliably readable straight away, so a
  // single refetch loses a race and the card sits on a stale number until the
  // player reloads. Two reasons: the public Base RPC is load-balanced, so the
  // node answering balanceOf can be a block behind the one that gave the server
  // its receipt; and on the 202 `submitted` path the mint genuinely isn't
  // confirmed yet. So poll briefly instead of guessing once.
  const [settling, setSettling] = useState(false);
  const balanceBeforeClaim = useRef<bigint | undefined>(undefined);

  const balance = useReadContract({
    address: TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId: REWARD_CHAIN.id,
    query: {
      enabled: Boolean(address && TOKEN_ADDRESS),
      refetchInterval: settling ? SETTLE_POLL_MS : false,
    },
  });

  // Stop the moment the new balance lands.
  useEffect(() => {
    if (settling && balance.data !== undefined && balance.data !== balanceBeforeClaim.current) {
      setSettling(false);
    }
  }, [settling, balance.data]);

  // Hard stop, so a mint that never confirms can't leave the card polling forever.
  useEffect(() => {
    if (!settling) return;
    const t = setTimeout(() => setSettling(false), SETTLE_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [settling]);

  const claimer = useBatchClaim({
    items: claimable,
    getAccessToken,
    onClaimed: () => {
      balanceBeforeClaim.current = balance.data;
      setSettling(true);
      void balance.refetch(); // try immediately; the interval covers the rest
      onClaimed();
    },
  });

  const balanceText =
    balance.data !== undefined ? `${formatUnits(balance.data, TOKEN_META.decimals)} $${TOKEN_META.symbol}`
    : balance.isLoading ? "…"
    : `— $${TOKEN_META.symbol}`;

  const wrongNetwork = isConnected && chainId !== REWARD_CHAIN.id;
  const connector = rewardConnector(connectors);
  const provider = active ?? connector;
  const metaMask = provider?.id === "io.metamask" ||
    (provider?.id === "injected" && window.ethereum?.isMetaMask);
  const walletName = metaMask ? "MetaMask" : "wallet";
  const n = claimable.length;
  const busy = claimer.status === "connecting" || claimer.status === "signing" || claimer.status === "minting";
  const busyLabel = claimer.status === "connecting" ? "Connecting…" : claimer.status === "signing" ? "Waiting for signature…" : "Minting…";

  // Signing in is a prerequisite, so it is rendered BEFORE the control it gates
  // in every branch. It used to sit at the bottom of the card, which meant that
  // when connected-but-signed-out you were shown an address, a balance and two
  // utility buttons, and only then told why no Claim button existed.
  const signInNote = (
    <p className="reward-wallet-signin">Sign in to your account to claim rewards.</p>
  );

  return (
    <div className="reward-wallet">
      <h3 className="reward-wallet-title">Rewards wallet</h3>

      {!connector && !isConnected ? (
        <>
          <p className="reward-wallet-note">Install MetaMask to hold your ${TOKEN_META.symbol} rewards.</p>
          {!isSignedIn && signInNote}
          <a className="reward-btn is-metamask" href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">
            <MetaMaskFox />
            Install MetaMask
          </a>
        </>
      ) : !isConnected || !address || !active ? (
        <>
          <p className="reward-wallet-note">
            {n > 0 ? `You have ${n} unclaimed reward${n === 1 ? "" : "s"}. ` : ""}
            Connect to view your ${TOKEN_META.symbol} balance on {REWARD_CHAIN.name}.
          </p>
          {!isSignedIn && signInNote}
          {connectionError && <p className="reward-error" role="alert">Wallet not connected. You can try again.</p>}
          <button type="button" className="reward-btn is-metamask" disabled={isPending || !connector}
            onClick={() => connector && connect({ connector })}>
            {metaMask && <MetaMaskFox />}
            {isPending ? "Connecting…" : "Connect " + walletName}
          </button>
        </>
      ) : (
        <>
          {/* who you are + what you hold: one group, ahead of anything to do */}
          <div className="reward-wallet-account">
            <div className="reward-wallet-row">
              {/* the fox keeps MetaMask present after login — connecting used to
                  replace a big branded button with no wallet identity at all */}
              <span className="reward-wallet-addr" title={address}>
                {metaMask && <MetaMaskFox size={14} />}
                {truncate(address)}
              </span>
              <button type="button" className="reward-link is-quiet" onClick={() => disconnect()}>Disconnect</button>
            </div>

            {/* network state belongs with the connection, and before the balance
                it explains — it used to sit under the Claim button */}
            {wrongNetwork && (
              <p className="reward-wallet-note">
                Rewards live on {REWARD_CHAIN.name}.{" "}
                <button type="button" className="reward-link" onClick={() => switchChain({ chainId: REWARD_CHAIN.id })}>Switch network</button>{" "}
                to see the token in your wallet.
              </p>
            )}

            <div className="reward-wallet-balance">
              <span className="reward-wallet-label">Balance</span>
              <span className="reward-wallet-amount-row">
                <span className="reward-wallet-amount">{balanceText}</span>
                {settling ? (
                  <span className="reward-wallet-settling" aria-live="polite">updating…</span>
                ) : n > 0 ? (
                  <span className="reward-wallet-pending">+{n} ready to claim</span>
                ) : null}
              </span>
            </div>
          </div>

          {claimer.status === "success" && claimer.result ? (
            <p className="reward-wallet-sub">
              {claimer.result.status === "submitted"
                ? `⏳ ${claimer.result.count} reward${claimer.result.count === 1 ? "" : "s"} sent — confirming on chain. `
                : `✓ Claimed ${claimer.result.count} reward${claimer.result.count === 1 ? "" : "s"}! `}
              <a className="reward-link" href={claimer.result.explorerUrl} target="_blank" rel="noopener noreferrer">BaseScan ↗</a>
            </p>
          ) : !isSignedIn ? (
            signInNote
          ) : n > 0 ? (
            <>
              {claimer.error && <p className="reward-error">{claimer.error}</p>}
              <button type="button" className="reward-btn is-primary" disabled={busy} onClick={claimer.claim}>
                {busy ? busyLabel : `Claim ${n} reward${n === 1 ? "" : "s"} (${n} $${TOKEN_META.symbol})`}
              </button>
            </>
          ) : (
            <p className="reward-wallet-sub">No outstanding rewards from the original games.</p>
          )}

          <div className="reward-wallet-actions">
            {/* "Add $CULT" read as "acquire more"; it adds the token to the
                wallet's watch list (EIP-747) */}
            {!wrongNetwork && <button type="button" className="reward-btn is-ghost"
              onClick={() => watchRewardToken(active)}>Add to {walletName}</button>}
            <a className="reward-btn is-ghost" href={`${EXPLORER}/token/${TOKEN_ADDRESS}?a=${address}`} target="_blank" rel="noopener noreferrer">BaseScan ↗</a>
          </div>
        </>
      )}

      {/* Deliberately outside every state branch, so it is visible at the one
          moment it matters most: when a real balance and a Claim button are on
          screen. The chain name comes from config rather than being typed out,
          so this can't quietly go stale if the deployment moves. */}
      <p className="reward-wallet-disclaimer">
        Demo token on {REWARD_CHAIN.name}, a test network. ${TOKEN_META.symbol} has no
        monetary value and can&rsquo;t be bought, sold or traded.
      </p>
    </div>
  );
}
