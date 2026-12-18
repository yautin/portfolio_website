// Read-only compatibility with the original two game_saves shapes. Each
// field in the old blob was itself a localStorage string. Do not hydrate
// them into a shared browser profile or accept a level name from storage.
export const originals = ["immune-defense", "microwell"];
const modes = ["easy", "normal", "hard"];

function json(text) {
  try {
    const value = typeof text === "string" && text.length < 16384 && JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* A corrupt field should not invalidate the other game. */ }
  return {};
}

export function deviceHistory() {
  try {
    return {
      "immune-defense": {
        immuneDefenseProgress: localStorage.getItem("immuneDefenseProgress"),
        immuneDefenseStars: localStorage.getItem("immuneDefenseStars"),
      },
      microwell: {
        microwellBest: localStorage.getItem("microwellBest"),
        microwellStats: localStorage.getItem("microwellStats"),
      },
    };
  } catch { return {}; }
}

const count = value => Number.isSafeInteger(value) && value > 0 ? value : 0;

export function archive(records = {}, ledger = []) {
  const immune = records["immune-defense"];
  const microwell = records.microwell;
  const raw = immune?.immuneDefenseProgress;
  const progress = typeof raw === "string" ? count(Number(raw)) : 0;
  const level = Math.max(1, Math.min(15, progress));
  const results = json(immune?.immuneDefenseStars);
  let stars = 0;
  for (let n = 1; n <= 15; n++) stars += Math.min(3, count(results[n]?.stars));
  const best = json(microwell?.microwellBest);
  const times = modes.filter(mode => Number.isFinite(best[mode]) && best[mode] >= 0)
    .map(mode => ({ mode, ms: best[mode] }));
  const wins = count(json(microwell?.microwellStats).wins);

  // The old UI credited 1 through (highest unlocked level - 1). A star
  // total and repeated wins were never independent claim identifiers.
  const earned = [
    ...Array.from({ length: level - 1 }, (_, n) => ({ game: "immune-defense", level: String(n + 1) })),
    ...times.map(({ mode }) => ({ game: "microwell", level: mode })),
  ];
  const settled = new Set(ledger
    .filter(row => originals.includes(row.game) && ["minted", "submitted"].includes(row.status))
    .map(row => row.game + ":" + row.level));
  const claimable = earned.filter(item => !settled.has(item.game + ":" + item.level));
  return { level, stars, times, wins, claimable, settled: settled.size };
}

export function missingHistory(records, device) {
  return Object.fromEntries(originals
    .filter(id => !Object.hasOwn(records, id) && device[id])
    .map(id => [id, device[id]]));
}
