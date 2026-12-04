// Stripe Billing webhook (TEST MODE). Verifies the signature, records the event id for idempotency,
// and syncs subscription status. Live keys must not be configured without explicit approval.
import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!secret || !key || !isSupabaseConfigured()) return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
  if (!key.startsWith("sk_test_") && process.env.STRIPE_ALLOW_LIVE !== "true") {
    return NextResponse.json({ error: "Live Stripe keys are disabled for this deployment" }, { status: 503 });
  }
  const stripe = new Stripe(key);
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  const db = createServiceClient();
  const { data: inserted } = await db.from("stripe_webhook_events").upsert({ id: event.id, type: event.type }, { onConflict: "id", ignoreDuplicates: true }).select("id");
  if (!inserted?.length) return NextResponse.json({ received: true, duplicate: true });

  try {
    if (event.type.startsWith("customer.subscription.")) {
      const sub = event.data.object as Stripe.Subscription;
      const item = sub.items.data[0];
      await db.from("subscriptions").update({
        status: sub.status === "canceled" ? "canceled" : sub.status === "past_due" ? "past_due" : sub.status === "trialing" ? "trialing" : sub.status === "active" ? "active" : "incomplete",
        cancel_at_period_end: sub.cancel_at_period_end,
        current_period_start: item ? new Date(item.current_period_start * 1000).toISOString() : null,
        current_period_end: item ? new Date(item.current_period_end * 1000).toISOString() : null,
      }).eq("stripe_subscription_id", sub.id);
    }
    await db.from("stripe_webhook_events").update({ processed_at: new Date().toISOString() }).eq("id", event.id);
  } catch (e) {
    await db.from("stripe_webhook_events").update({ error: String(e) }).eq("id", event.id);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
