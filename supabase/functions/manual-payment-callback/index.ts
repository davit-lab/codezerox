import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
};

// Manual payment confirmation endpoint.
// Security: the receiving user_id is taken from the link's intended_user_id (set by admin),
// not from caller-supplied query params, to prevent privilege assignment to arbitrary users.
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const admin = createClient(supabaseUrl, service);

    const url = new URL(req.url);
    let token = url.searchParams.get("token");

    if (!token && (req.method === "POST")) {
      try {
        const body = await req.json();
        token = token || body.token;
      } catch {}
    }

    if (!token) {
      return new Response(JSON.stringify({ error: "token required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: link } = await admin
      .from("manual_payment_links")
      .select("*")
      .eq("callback_token", token)
      .eq("is_active", true)
      .maybeSingle();

    if (!link) {
      return new Response(JSON.stringify({ error: "invalid token" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Recipient is the user the admin attached to the link. A link without a recipient
    // can only be confirmed by a signed-in admin, who names the buyer in user_id.
    let userId: string | null = link.intended_user_id ?? null;
    if (!userId) {
      const authHeader = req.headers.get("Authorization") ?? "";
      let callerId: string | null = null;
      if (authHeader.startsWith("Bearer ")) {
        const user = createClient(supabaseUrl, anon, {
          global: { headers: { Authorization: authHeader } },
        });
        const { data: { user: authUser } } = await user.auth.getUser();
        callerId = authUser?.id ?? null;
      }
      if (!callerId) {
        return new Response(JSON.stringify({ error: "unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: adminRole } = await admin.from("user_roles").select("role")
        .eq("user_id", callerId).eq("role", "admin").maybeSingle();
      if (!adminRole) {
        return new Response(JSON.stringify({ error: "forbidden" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const target = url.searchParams.get("user_id") ?? "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target)) {
        return new Response(JSON.stringify({ error: "user_id required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: targetProfile } = await admin.from("profiles").select("user_id").eq("user_id", target).maybeSingle();
      if (!targetProfile) {
        return new Response(JSON.stringify({ error: "user not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      userId = target;
    }

    // Grant access
    if (link.book_id) {
      const { data: existing } = await admin
        .from("purchases").select("id")
        .eq("user_id", userId).eq("book_id", link.book_id).maybeSingle();
      if (!existing) {
        await admin.from("purchases").insert({ user_id: userId, book_id: link.book_id });
      }
    }

    // Log transaction
    await admin.from("bank_transactions").insert({
      user_id: userId,
      provider: "manual",
      amount: link.amount || 0,
      currency: link.currency,
      status: "completed",
      bank_order_id: link.id,
      items: [{ type: link.book_id ? "book" : "manual", book_id: link.book_id, price: link.amount }],
      callback_received_at: new Date().toISOString(),
    });

    return new Response(JSON.stringify({ ok: true, granted: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500, headers: corsHeaders });
  }
});
