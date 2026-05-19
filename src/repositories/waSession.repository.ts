import { supabase } from "../lib/supabase";

type Status = "QR" | "READY" | "DISCONNECTED";

class WaSessionRepository {
  async upsert(session_id: string, user_id: string, data: {
    phone?: string | null;
    status: Status;
  }) {
    const { data: result, error } = await supabase
      .from("wa_sessions")
      .upsert(
        {
          session_id,
          user_id,
          phone: data.phone ?? null,
          status: data.status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "session_id" }
      )
      .select()
      .single();

    if (error) {
      console.error("❌ DB UPSERT ERROR:", error);
      return null;
    }

    return result;
  }

  async updateStatus(session_id: string,user_id: string, status: Status) {
    const { data, error } = await supabase
      .from("wa_sessions")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", session_id)
      .eq("user_id", user_id) // 👈 WAJIB FILTER TENANT
      .select()
      .single();

    if (error) {
      console.error("❌ DB UPDATE ERROR:", error);
      return null;
    }

    return data;
  }

  async getReadySessions() {
    const { data, error } = await supabase
      .from("wa_sessions")
      .select("session_id, updated_at,user_id")
      .eq("status", "READY")
      .eq("is_deleted",false)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error(error);
      return [];
    }

    return data || [];
  }
}
export const waSessionRepo = new WaSessionRepository();