import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function ensureProfile(supabase: any, user: any) {
  const { data: profile } = await supabase.from("profiles").select("user_id").eq("user_id", user.id).maybeSingle();
  if (profile) return false;
  await supabase.from("profiles").insert({
    user_id: user.id, email: user.email || "", full_name: user.user_metadata?.full_name || "",
  });
  const { data: role } = await supabase.from("user_roles").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!role) await supabase.from("user_roles").insert({ user_id: user.id, role: "user" });
  return true;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: { user: caller } } = await supabase.auth.getUser(token);
    if (!caller) return json({ error: "Unauthorized" }, 401);

    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: caller.id, _role: "admin" });
    if (!isAdmin) {
      const created = await ensureProfile(supabase, caller);
      return json({ synced: created ? 1 : 0 });
    }

    const { data: { users }, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (error) throw error;
    let count = 0;
    for (const u of users || []) if (await ensureProfile(supabase, u)) count++;
    return json({ total_auth_users: users?.length || 0, synced: count });
  } catch (_e) {
    return json({ error: "sync failed" }, 500);
  }
});
