import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const ADMIN_EMAIL = "tslil157@gmail.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    // Verify caller is the admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }
    const token = authHeader.replace("Bearer ", "");
    let claims: any = null;
    try {
      const payload = token.split(".")[1];
      const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
      const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      claims = JSON.parse(atob(padded));
    } catch (_) {
      return json({ error: "Unauthorized" }, 401);
    }
    if (!claims?.sub || !claims?.exp || claims.exp * 1000 < Date.now()) {
      return json({ error: "Unauthorized" }, 401);
    }
    const email: string | undefined = claims.email;
    if (email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      return json({ error: "Forbidden" }, 403);
    }
    const callerUserId: string = claims.sub;

    const { action, payload } = await req.json();

    if (action === "dashboard") {
      const [{ data: usersList }, { data: feedback }, { count: installsTotal }, { count: installs7 }] = await Promise.all([
        supabase.auth.admin.listUsers({ perPage: 1000 }),
        supabase.from("feedback").select("*").order("created_at", { ascending: false }),
        supabase.from("pwa_installations").select("*", { count: "exact", head: true }),
        supabase.from("pwa_installations").select("*", { count: "exact", head: true })
          .gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString()),
      ]);
      const all = usersList?.users ?? [];
      const now = Date.now();
      const d7 = now - 7 * 86400000;
      const d30 = now - 30 * 86400000;
      const stats = {
        total_users: all.length,
        users_last_7_days: all.filter((u) => new Date(u.created_at).getTime() >= d7).length,
        users_last_30_days: all.filter((u) => new Date(u.created_at).getTime() >= d30).length,
        pwa_installs_total: installsTotal ?? 0,
        pwa_installs_last_7_days: installs7 ?? 0,
      };
      return json({ stats, feedback: feedback ?? [] });
    }

    if (action === "list_users") {
      const { data: usersList } = await supabase.auth.admin.listUsers({ perPage: 1000 });
      const all = usersList?.users ?? [];
      const ids = all.map((u) => u.id);
      const [{ data: profiles }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("user_id, first_name, last_name, gender, signup_source").in("user_id", ids),
        supabase.from("user_roles").select("user_id, role").in("user_id", ids),
      ]);
      const pMap = new Map((profiles ?? []).map((p: any) => [p.user_id, p]));
      const adminSet = new Set((roles ?? []).filter((r: any) => r.role === "admin").map((r: any) => r.user_id));
      const rows = all.map((u) => {
        const p: any = pMap.get(u.id) ?? {};
        return {
          user_id: u.id,
          email: u.email ?? null,
          first_name: p.first_name ?? null,
          last_name: p.last_name ?? null,
          gender: p.gender ?? null,
          signup_source: p.signup_source ?? null,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at ?? null,
          is_admin: adminSet.has(u.id),
        };
      }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return json({ users: rows });
    }

    if (action === "delete_user") {
      const id = payload?.user_id as string;
      if (!id) return json({ error: "user_id required" }, 400);
      if (id === callerUserId) {
        return json({ error: "Cannot delete yourself" }, 400);
      }
      const { error } = await supabase.auth.admin.deleteUser(id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === "toggle_feedback") {
      const id = payload?.id as string;
      const value = !!payload?.value;
      const { error } = await supabase.from("feedback").update({ is_resolved: value }).eq("id", id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
