import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "../../../../lib/firebaseAdmin";
import { getStripe } from "../../../../lib/stripe";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { priceId } = await req.json();
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const idToken = authHeader.split(" ")[1];
    const decoded = await adminAuth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const stripe = getStripe();

    // Ensure we have a Stripe customer for this user
    const userDocRef = adminDb().doc(`users/${uid}`);
    const snap = await userDocRef.get();
    const data = snap.exists ? snap.data() : {};
    let customerId: string | undefined = data?.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        metadata: { uid },
      });
      customerId = customer.id;
      await userDocRef.set({ stripeCustomerId: customerId }, { merge: true });
    }

    const domain = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const successUrl = `${domain}/profile?upgraded=true`;
    const cancelUrl = `${domain}/`;

    const price = priceId || process.env.STRIPE_PRICE_ID;
    if (!price) {
      return NextResponse.json({ error: "Missing STRIPE_PRICE_ID" }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [
        {
          price,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: false,
      subscription_data: {
        trial_period_days: undefined,
        metadata: { uid },
      },
      metadata: { uid },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

