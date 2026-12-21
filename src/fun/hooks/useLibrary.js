import { useEffect, useState, useSyncExternalStore } from "react";
import { Library } from "../../../arcade/packages/platform/library";
import { cloud } from "../cloud";

function clearReplays(id, profile, generation) {
  if (id !== "long-dog-grand-prix") return;
  // The fresh generation cannot access earlier ghosts even if local storage is unavailable.
  void import("../../../arcade/packages/long-dog-grand-prix/replay")
    .then(({ clearLines }) => clearLines(profile, generation))
    .catch(() => {});
}

// The owner of this hook is keyed by profile. A new session therefore gets a
// new local store, including when a different tab signs in or signs out.
export function useLibrary(profile) {
  const [library] = useState(() => new Library(profile, cloud, undefined, clearReplays));
  const state = useSyncExternalStore(library.subscribe, library.snapshot);
  useEffect(() => {
    const receive = event => library.storage(event.key);
    window.addEventListener("storage", receive);
    window.addEventListener("online", library.sync);
    window.addEventListener("focus", library.sync);
    void library.sync();
    return () => {
      window.removeEventListener("storage", receive);
      window.removeEventListener("online", library.sync);
      window.removeEventListener("focus", library.sync);
      library.disconnect();
    };
  }, [library]);
  return { library, ...state };
}
