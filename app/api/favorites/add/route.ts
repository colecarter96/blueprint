import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "../../../../lib/firebaseAdmin";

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

    const { videoId } = await req.json();
    if (!videoId) {
      return NextResponse.json({ error: "Missing videoId" }, { status: 400 });
    }

    // Read user subscription state
    const userRef = adminDb().doc(`users/${uid}`);
    const userSnap = await userRef.get();
    const user = userSnap.data() || {};
    const isPro = !!user.pro;

    // Count existing favorites
    const col = adminDb().collection(`users/${uid}/favorites`);
    const countSnap = await col.get();
    const count = countSnap.size;

    if (!isPro && count >= 3) {
      return NextResponse.json({ error: "Upgrade required", code: "LIMIT_REACHED", count }, { status: 402 });
    }

    await col.add({ videoId, createdAt: new Date() });
    return NextResponse.json({ ok: true, count: count + 1 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

