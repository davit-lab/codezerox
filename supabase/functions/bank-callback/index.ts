import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Retired: payments run through Flitt (flitt-payment / flitt-payment-callback),
// which verifies signed callbacks and prices orders server-side.
serve((req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  return new Response(JSON.stringify({ error: "This payment endpoint is no longer available" }), {
    status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
