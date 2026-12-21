import type { Connector } from "wagmi";
import { TOKEN_ADDRESS, TOKEN_META } from "./config";

// Prompt the connected wallet to track the reward token (EIP-747 wallet_watchAsset).
// No-op if the feature is unconfigured, there's no injected wallet, or the user
// declines. Ask the active connector, even when a second wallet is installed.
export async function watchRewardToken(connector: Connector): Promise<void> {
  if (!TOKEN_ADDRESS) return;
  try {
    const provider = await connector.getProvider() as Window["ethereum"];
    if (!provider?.request) return;
    await provider.request({
      method: "wallet_watchAsset",
      params: {
        type: "ERC20",
        options: { address: TOKEN_ADDRESS, symbol: TOKEN_META.symbol, decimals: TOKEN_META.decimals },
      },
    });
  } catch {
    /* user declined — ignore */
  }
}
