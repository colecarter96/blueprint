import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "../../../../lib/firebaseAdmin";
import { getStripe } from "../../../../lib/stripe";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const idToken = authHeader.split(" ")[1];
    const decoded = await adminAuth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const userDoc = await adminDb().doc(`users/${uid}`).get();
    const customerId = userDoc.data()?.stripeCustomerId;
    if (!customerId) {
      return NextResponse.json({ error: "No Stripe customer" }, { status: 400 });
    }

    const stripe = getStripe();
    const domain = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const portal = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${domain}/profile`,
    });

    return NextResponse.json({ url: portal.url });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

