// Initiates a Tranzila payment for a given order_id.
// If TRANZILA_TERMINAL_NAME is not configured yet, returns { configured: false }
// so the frontend can fall back to a "pending payment" thank-you page.
//
// When configured, returns { configured: true, payment_url } pointing to the
// Tranzila hosted page (TranzilaPay), pre-filled with the order amount.
//
// Tranzila standard hosted-page flow docs:
//   https://docs.tranzila.com/reference/redirect-to-hosted-page
//
// On success Tranzila redirects the buyer to TRANZILA_SUCCESS_URL with the
// transaction details in the query string. We rely on `tranzila-webhook`
// (the "notify" URL configured in Tranzila's terminal) to confirm payment
// server-side and update the order.

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const TERMINAL = Deno.env.get("TRANZILA_TERMINAL_NAME");
const SUCCESS_URL = Deno.env.get("TRANZILA_SUCCESS_URL");
const FAIL_URL = Deno.env.get("TRANZILA_FAIL_URL");
const NOTIFY_URL = Deno.env.get("TRANZILA_NOTIFY_URL"); // optional; defaults to webhook

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const orderId: string | undefined = body?.order_id;
    if (!orderId) {
      return new Response(JSON.stringify({ error: "missing order_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!TERMINAL) {
      return new Response(
        JSON.stringify({ configured: false, message: "Tranzila not configured yet" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: order, error } = await supabase
      .from("orders")
      .select("id, order_number, total, customer_email, customer_name, customer_phone")
      .eq("id", orderId)
      .single();
    if (error || !order) {
      return new Response(JSON.stringify({ error: "order not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build Tranzila hosted-page URL.
    // Required: supplier (terminal name), sum, currency (1=ILS), tranmode (A=charge).
    // We pass order_id in custom fields (myid, idx) so the notify webhook can match.
    const projectRef = (SUPABASE_URL.match(/^https?:\/\/([^.]+)\./) || [])[1];
    const notify =
      NOTIFY_URL || `https://${projectRef}.supabase.co/functions/v1/tranzila-webhook`;

    const params = new URLSearchParams({
      supplier: TERMINAL,
      sum: Number(order.total).toFixed(2),
      currency: "1",
      tranmode: "A",
      cred_type: "1",
      lang: "il",
      pdesc: `הזמנה #${order.order_number}`,
      contact: order.customer_name || "",
      email: order.customer_email || "",
      phone: order.customer_phone || "",
      myid: order.id,
      idx: String(order.order_number),
      notify_url_address: notify,
    });
    if (SUCCESS_URL) params.set("success_url_address", SUCCESS_URL);
    if (FAIL_URL) params.set("fail_url_address", FAIL_URL);

    const payment_url = `https://direct.tranzila.com/${TERMINAL}/iframenew.php?${params.toString()}`;

    return new Response(JSON.stringify({ configured: true, payment_url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
