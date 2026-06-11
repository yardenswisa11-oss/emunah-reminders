// Tranzila notify-URL webhook.
// Tranzila POSTs the transaction result (form-urlencoded) to this URL after
// a payment attempt. We look up the order by `myid` (the order UUID we sent
// when redirecting to the hosted page), verify the response code, and update
// `orders.payment_status` accordingly.
//
// Tranzila docs: https://docs.tranzila.com/reference/notify-url

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    let payload: Record<string, string> = {};
    const ct = req.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      payload = await req.json();
    } else {
      const form = await req.formData();
      form.forEach((v, k) => (payload[k] = String(v)));
    }

    const orderId = payload.myid;
    const responseCode = payload.Response || payload.response;
    const txnId = payload.ConfirmationCode || payload.confirmation_code || payload.index;

    if (!orderId) {
      return new Response("missing myid", { status: 400, headers: corsHeaders });
    }

    // Tranzila response "000" means success.
    const success = responseCode === "000";

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: order } = await supabase
      .from("orders")
      .update({
        payment_status: success ? "paid" : "failed",
        tranzila_transaction_id: txnId || null,
        tranzila_response: payload,
      })
      .eq("id", orderId)
      .select("id, discount_code, gift_card_code, gift_card_amount")
      .maybeSingle();

    // On successful payment: bump discount usage and deduct gift card balance.
    if (success && order) {
      if (order.discount_code) {
        const { data: dc } = await supabase
          .from("discount_codes")
          .select("used_count")
          .eq("code", order.discount_code)
          .maybeSingle();
        if (dc) {
          await supabase
            .from("discount_codes")
            .update({ used_count: (dc.used_count ?? 0) + 1 })
            .eq("code", order.discount_code);
        }
      }
      if (order.gift_card_code && Number(order.gift_card_amount) > 0) {
        const { data: gc } = await supabase
          .from("gift_cards")
          .select("balance")
          .eq("code", order.gift_card_code)
          .maybeSingle();
        if (gc) {
          const newBalance = Math.max(0, Number(gc.balance) - Number(order.gift_card_amount));
          await supabase
            .from("gift_cards")
            .update({
              balance: newBalance,
              status: newBalance === 0 ? "redeemed" : "active",
            })
            .eq("code", order.gift_card_code);
        }
      }
    }

    return new Response("ok", { status: 200, headers: corsHeaders });
  } catch (err) {
    console.error("tranzila-webhook error", err);
    return new Response((err as Error).message, { status: 500, headers: corsHeaders });
  }
});
