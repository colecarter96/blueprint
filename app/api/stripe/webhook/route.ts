import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "../../../../lib/stripe";
import { adminDb } from "../../../../lib/firebaseAdmin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const sig = headers().get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !webhookSecret) {
    return NextResponse.json({ error: "Missing signature or secret" }, { status: 400 });
  }

  let event;
  const raw = await req.text();
  try {
    event = stripe.webhooks.constructEvent(raw, sig, webhookSecret);
  } catch (err: any) {
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as any;
        const uid = session.metadata?.uid;
        const customerId = session.customer as string;
        if (uid && customerId) {
          await adminDb().doc(`users/${uid}`).set(
            {
              stripeCustomerId: customerId,
            },
            { merge: true }
          );
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as any;
        const customerId = sub.customer as string;
        const status = sub.status as string; // active, canceled, past_due
        const currentPeriodEnd = sub.current_period_end as number | undefined;

        // Find user by customerId
        const snap = await adminDb()
          .collection("users")
          .where("stripeCustomerId", "==", customerId)
          .limit(1)
          .get();
        if (!snap.empty) {
          const doc = snap.docs[0];
          const pro = status === "active" || status === "trialing";
          await doc.ref.set(
            {
              subscriptionStatus: status,
              currentPeriodEnd: currentPeriodEnd ? new Date(currentPeriodEnd * 1000) : null,
              pro,
            },
            { merge: true }
          );
        }
        break;
      }
      default:
        break;
    }
    return NextResponse.json({ received: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};

