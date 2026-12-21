import { supabase } from "./supabaseClient";

// Compare the server's revision on every update. Two tabs starting from an
// empty slot race on the primary key. Re-read and merge the winner's record.
export const cloud = !supabase ? undefined : {
  async read(user, game, signal) {
    const { data, error } = await supabase
      .from("game_saves")
      .select("save_data,updated_at")
      .eq("user_id", user)
      .eq("game_id", game)
      .abortSignal(signal)
      .maybeSingle();
    if (error) throw error;
    return data ? { data: data.save_data, revision: data.updated_at } : null;
  },

  async put(user, game, book, revision, signal) {
    const table = supabase.from("game_saves");
    const query = revision
      ? table.update({ save_data: book }).eq("user_id", user).eq("game_id", game).eq("updated_at", revision)
      : table.insert({ user_id: user, game_id: game, save_data: book });
    const { data, error } = await query.select("updated_at").abortSignal(signal);
    if (error?.code === "23505") return false;
    if (error) throw error;
    return data?.length === 1;
  },
};
