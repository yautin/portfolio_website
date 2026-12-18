import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Supabase emits INITIAL_SESSION as part of this subscription. A separate
// getSession promise could overwrite a later sign-out or account switch.
export function useSession() {
  const [session, setSession] = useState(null);
  const [recovery, setRecovery] = useState(false);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) return;
    let live = true;
    // A stalled auth refresh must never lock a visitor out of guest play.
    const timer = setTimeout(() => setReady(true), 2000);
    const { data: sub } = supabase.auth.onAuthStateChange((event, current) => {
      if (!live) return;
      clearTimeout(timer);
      setReady(true);
      setSession(current);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      else if (!current || event === "SIGNED_IN") setRecovery(false);
    });
    return () => {
      live = false;
      clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  const user = session?.user.id;
  const getAccessToken = useCallback(async () => {
    if (!supabase || !user) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id === user ? data.session.access_token : null;
  }, [user]);

  return { session, ready, getAccessToken, recovery, dismissRecovery: () => setRecovery(false) };
}
