import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FLITT_URL = "https://pay.flitt.com/api/checkout/url";

async function sha1(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-1", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Flitt signature: sha1 of secret_key + all non-empty params (alphabetical) joined by '|'
async function buildSignature(secretKey: string, params: Record<string, any>): Promise<string> {
  const keys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort();
  const parts = [secretKey, ...keys.map((k) => String(params[k]))];
  return await sha1(parts.join("|"));
}

const ALLOWED_ORIGINS = ["https://codezero.ge", "https://www.codezero.ge", "https://codeddaa.lovable.app"];
function safeOrigin(origin: string | null): string {
  const o = (origin || "").replace(/\/$/, "");
  if (ALLOWED_ORIGINS.includes(o)) return o;
  if (/^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(o) || /^https:\/\/[a-z0-9-]+\.lovableproject\.com$/.test(o)) return o;
  return "https://codezero.ge";
}

const PRICING_KEYS: Record<string, string[]> = {
  vacancy_package: ["vacancy_basic", "vacancy_featured", "vacancy_premium", "pkg_basic", "pkg_normal", "pkg_premium", "pkg_depremium"],
  project_upload: ["marketplace_upload"],
  freelancer_subscription: ["freelancer_monthly", "freelancer_pro"],
};

// Rebuild every cart item from server-side catalog prices; never trust client prices.
async function priceItems(admin: any, userId: string, raw: any[]): Promise<any[]> {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) throw new Error("Invalid items");
  const cfg = async (key: string) => {
    const { data } = await admin.from("pricing_config").select("amount_gel").eq("key", key).maybeSingle();
    if (!data) throw new Error("Unknown price");
    return Number(data.amount_gel);
  };
  const out: any[] = [];
  for (const i of raw) {
    const t = i?.type;
    if (t === "book") {
      const { data: b } = await admin.from("books").select("id,title,price,is_free").eq("id", i.book_id).maybeSingle();
      if (!b) throw new Error("Book not found");
      out.push({ type: t, book_id: b.id, name: b.title, price: b.is_free ? 0 : Number(b.price || 0),
        ...(typeof i.recipient_id === "string" ? { recipient_id: i.recipient_id, is_anonymous: !!i.is_anonymous, message: typeof i.message === "string" ? i.message.slice(0, 500) : null } : {}) });
    } else if (t === "credit_package") {
      const { data: c } = await admin.from("credit_packages").select("id,name,price_gel,credits").eq("id", i.package_id).maybeSingle();
      if (!c) throw new Error("Package not found");
      out.push({ type: t, package_id: c.id, name: c.name, price: Number(c.price_gel), credits: c.credits });
    } else if (t === "course") {
      const { data: c } = await admin.from("courses").select("id,title,monthly_price").eq("id", i.course_id).maybeSingle();
      if (!c) throw new Error("Course not found");
      out.push({ type: t, course_id: c.id, name: c.title, price: Number(c.monthly_price || 0) });
    } else if (t === "video_course") {
      const { data: c } = await admin.from("video_courses").select("id,title,price_gel").eq("id", i.course_id).maybeSingle();
      if (!c) throw new Error("Course not found");
      out.push({ type: t, course_id: c.id, name: c.title, price: Number(c.price_gel || 0) });
    } else if (t === "exam") {
      const { data: e } = await admin.from("certification_exams").select("id,name,price_gel").eq("id", i.exam_id).maybeSingle();
      if (!e) throw new Error("Exam not found");
      const price = Number(e.price_gel) > 0 ? Number(e.price_gel) : await cfg("certification_exam");
      out.push({ type: t, exam_id: e.id, name: e.name, price });
    } else if (t === "mentoring") {
      const { data: r } = await admin.from("mentoring_registrations").select("id,user_id,package_id").eq("id", i.package_id).maybeSingle();
      if (!r || r.user_id !== userId) throw new Error("Registration not found");
      const { data: pk } = await admin.from("mentoring_packages").select("name,price_gel").eq("id", r.package_id).maybeSingle();
      if (!pk) throw new Error("Package not found");
      out.push({ type: t, package_id: r.id, name: pk.name, price: Number(pk.price_gel) });
    } else if (t === "kids_activation") {
      out.push({ type: t, child_id: typeof i.child_id === "string" ? i.child_id.slice(0, 64) : undefined, name: String(i.name || "Kids").slice(0, 200), price: await cfg("kids_monthly") });
    } else if (t === "codelingo_pro") {
      out.push({ type: t, title: "კოდელინგო Pro — 30 დღე", price: await cfg("codelingo_pro") });
    } else if (t === "hacklingo_pro") {
      out.push({ type: t, title: "ჰაკლინგო Pro — 30 დღე", price: await cfg("hacklingo_pro") });
    } else if (PRICING_KEYS[t]) {
      const key = String(i.pricing_key || "");
      if (!PRICING_KEYS[t].includes(key)) throw new Error("Unknown package");
      out.push({ type: t, name: String(i.name || key).slice(0, 200), package_id: key, pricing_key: key, price: await cfg(key) });
    } else {
      throw new Error("Unsupported item");
    }
  }
  return out;
}

// Best active book-bundle discount for the books in the order (mirrors the storefront rule).
async function bundleDiscount(admin: any, items: any[]): Promise<number> {
  const bookPrices = new Map<string, number>();
  for (const i of items) if (i.type === "book" && !i.recipient_id) bookPrices.set(i.book_id, Number(i.price));
  if (bookPrices.size === 0) return 0;
  const now = new Date().toISOString();
  const { data: bundles } = await admin.from("book_bundles")
    .select("id, discount_type, discount_value, starts_at, expires_at, book_bundle_items(book_id)")
    .eq("is_active", true);
  let best = 0;
  for (const b of bundles || []) {
    if (b.starts_at && b.starts_at > now) continue;
    if (b.expires_at && b.expires_at < now) continue;
    const ids = (b.book_bundle_items || []).map((x: any) => x.book_id);
    if (!ids.length || !ids.every((id: string) => bookPrices.has(id))) continue;
    const total = ids.reduce((s: number, id: string) => s + (bookPrices.get(id) || 0), 0);
    const off = b.discount_type === "percentage" ? total * (Number(b.discount_value) / 100) : Math.min(Number(b.discount_value), total);
    if (off > best) best = off;
  }
  return best;
}

async function getSettings(admin: any): Promise<Record<string, string>> {
  const { data } = await admin
    .from("payment_settings")
    .select("setting_key, setting_value, is_active")
    .eq("provider", "flitt");
  if (!data?.length) throw new Error("Flitt არ არის კონფიგურირებული");
  const active = data.some((s: any) => s.is_active);
  if (!active) throw new Error("Flitt გადახდა გამორთულია");
  const out: Record<string, string> = {};
  for (const s of data) out[s.setting_key] = s.setting_value;
  if (!out.merchant_id || !out.secret_key) throw new Error("Flitt: merchant_id ან secret_key არ არის");
  return out;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, service);

    const body = await req.json();
    const { action } = body;

    // ===== CALLBACK from Flitt (no auth) =====
    if (action === "callback") {
      const payload = body.payload || body;

      const settings = await getSettings(admin);
      const { signature, response_signature_string, ...rest } = payload;

      // Verify signature
      const computed = await buildSignature(settings.secret_key, rest);
      if (!signature || computed !== signature) {
        console.error("Signature mismatch");
        return new Response(JSON.stringify({ error: "bad signature" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const transactionId = payload.order_id;
      const orderStatus = payload.order_status;
      const finalStatus = orderStatus === "approved" ? "completed"
        : orderStatus === "declined" ? "failed"
        : orderStatus === "reversed" ? "cancelled"
        : "processing";

      const { data: txn } = await admin.from("bank_transactions").select("*").eq("id", transactionId).maybeSingle();
      if (!txn) return new Response(JSON.stringify({ error: "txn not found" }), { status: 404, headers: corsHeaders });

      await admin.from("bank_transactions").update({
        status: finalStatus,
        bank_status: orderStatus,
        bank_order_id: String(payload.payment_id || ""),
        callback_received_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).eq("id", transactionId);

      // Process purchases on success
      if (finalStatus === "completed" && txn.items && txn.status !== "completed") {
        for (const item of txn.items as any[]) {
          if (item.type === "book" && item.book_id) {
            await admin.from("purchases").insert({ user_id: txn.user_id, book_id: item.book_id });
          } else if (item.type === "credit_package" && item.package_id) {
            await admin.from("credit_purchases").insert({
              user_id: txn.user_id, package_id: item.package_id,
              credits: item.credits || 0, amount_gel: item.price || 0, status: "completed",
            });
            await admin.rpc("add_user_credits", { _user_id: txn.user_id, _amount: item.credits || 0 });
          }
        }
      }

      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ===== Authenticated actions =====
    const userClient = createClient(supabaseUrl, anon, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });

    if (action === "initiate") {
      const { discount, site_credits_used, payment_type, promo_code } = body;
      let items: any[];
      try { items = await priceItems(admin, user.id, body.items); }
      catch (e) { return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Invalid items" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }); }
      let totalAmount = (items || []).reduce((s: number, i: any) => s + (i.price || 0), 0);
      const creditsUsed = Math.max(0, Number(site_credits_used) || 0);
      const bundleOff = await bundleDiscount(admin, items);
      if (bundleOff > 0) totalAmount = Math.max(0, totalAmount - bundleOff);
      if (creditsUsed > 0) {
        const { data: wallet } = await admin
          .from("site_credits_wallet")
          .select("balance")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!wallet || Number(wallet.balance) < creditsUsed) {
          return new Response(JSON.stringify({ error: "არასაკმარისი საიტის კრედიტი" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Credits are deducted by the payment callback once the order is paid.
      }

      let promoItem: any = null;
      if (promo_code && typeof promo_code === "string") {
        const { data: pr } = await admin.rpc("validate_promo_code", { _code: promo_code });
        const row = Array.isArray(pr) ? pr[0] : pr;
        if (!row) return new Response(JSON.stringify({ error: "პრომოკოდი არასწორია ან ვადაგასულია" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        const base = totalAmount;
        const off = row.discount_type === "percentage" ? Math.round(base * Number(row.discount_value)) / 100 : Math.min(Number(row.discount_value), base);
        totalAmount = Math.max(0, base - off);
        promoItem = { type: "promo_code", code: row.code, amount: off, order_total: base };
      }
      const creditsApplied = Math.min(creditsUsed, totalAmount);
      totalAmount = Math.max(0, Math.round((totalAmount - creditsApplied) * 100) / 100);

      const settings = await getSettings(admin);

      const txnItems = [
        ...(items || []),
        ...(creditsApplied > 0 ? [{ type: "site_credits", amount: creditsApplied }] : []),
        ...(promoItem ? [promoItem] : []),
      ];

      const { data: txn, error: txnErr } = await admin.from("bank_transactions").insert({
        user_id: user.id, provider: "flitt", amount: totalAmount, currency: "GEL",
        status: "pending", items: txnItems, discount_amount: bundleOff + creditsApplied + (promoItem?.amount || 0),
      }).select("id").single();
      if (txnErr || !txn) throw new Error("ტრანზაქცია ვერ შეიქმნა");

      const transactionId = txn.id;

      // Fully covered (free items, promo, credits): fulfil through the signed callback, no card payment needed.
      if (totalAmount <= 0) {
        const cb: Record<string, any> = {
          order_id: transactionId, order_status: "approved", merchant_id: Number(settings.merchant_id),
          amount: 0, currency: "GEL", payment_id: `free_${transactionId.slice(0, 8)}`,
        };
        cb.signature = await buildSignature(settings.secret_key, cb);
        const r = await fetch(`${supabaseUrl}/functions/v1/flitt-payment-callback`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cb),
        });
        if (!r.ok) throw new Error("შეკვეთის დასრულება ვერ მოხერხდა");
        return new Response(JSON.stringify({ success: true, free: true, transaction_id: transactionId }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const siteUrl = safeOrigin(req.headers.get("origin"));
      const responseUrl = `${siteUrl}/payment-status?order_id=${transactionId}`;
      const callbackUrl = `${supabaseUrl}/functions/v1/flitt-payment-callback`;

      const params: Record<string, any> = {
        order_id: transactionId,
        merchant_id: Number(settings.merchant_id),
        order_desc: `CodeZero შეკვეთა #${transactionId.slice(0, 8)}`,
        amount: Math.round(totalAmount * 100), // tetri
        currency: "GEL",
        response_url: responseUrl,
        server_callback_url: callbackUrl,
      };
      const useCredit = payment_type === "credit" && settings.credit_secret_key;
      const secretKey = useCredit ? settings.credit_secret_key : settings.secret_key;
      const signature = await buildSignature(secretKey, params);

      const flittRes = await fetch(FLITT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: { ...params, signature } }),
      });
      const flittData = await flittRes.json();
      console.log("Flitt response:", JSON.stringify(flittData));

      if (flittData?.response?.response_status !== "success") {
        const msg = flittData?.response?.error_message || "Flitt გადახდის შექმნა ვერ მოხერხდა";
        await admin.from("bank_transactions").update({ status: "failed", error_message: msg }).eq("id", transactionId);
        throw new Error(msg);
      }

      await admin.from("bank_transactions").update({
        status: "processing",
        bank_order_id: String(flittData.response.payment_id || ""),
      }).eq("id", transactionId);

      return new Response(JSON.stringify({
        success: true,
        payment_url: flittData.response.checkout_url,
        transaction_id: transactionId,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "check_status") {
      const { transaction_id } = body;
      const { data: txn } = await userClient.from("bank_transactions").select("*").eq("id", transaction_id).maybeSingle();
      if (!txn) return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: corsHeaders });
      return new Response(JSON.stringify({ status: txn.status, amount: txn.amount }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: corsHeaders });
  } catch (e) {
    console.error("Flitt error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
