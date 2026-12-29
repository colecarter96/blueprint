import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

// No "/" allowed: the email is used as the Firestore document ID.
const EMAIL_RE = /^[^\s@/]+@[^\s@/]+\.[^\s@/]{2,}$/;
const ROLES = ["creator", "brand", "agency", "editor", "other"];
const INTERESTS = ["hooks", "structure", "ctas", "editing", "thumbnails", "formats"];
const ALREADY_EXISTS = 6; // gRPC status code Firestore uses for create() on an existing doc

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

function normalizeEmail(value: unknown) {
  const email = String(value ?? "").trim().toLowerCase();
  return email && email.length <= 254 && EMAIL_RE.test(email) ? email : null;
}

/** Join the waitlist. Returns a one-off token that lets this visitor add survey answers. */
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!body) return bad("Invalid request.");

  // Honeypot: real visitors never see or fill this field, bots often do.
  if (body.company) return NextResponse.json({ ok: true, alreadyJoined: false });

  const email = normalizeEmail(body.email);
  if (!email) return bad("Please enter a valid email address.");

  const source = typeof body.source === "string" ? body.source.slice(0, 64) : null;
  const token = randomUUID();

  try {
    // Email as doc ID means each address can only sign up once.
    await adminDb().collection("waitlist").doc(email).create({
      email,
      source,
      role: null,
      interests: [],
      surveyToken: token,
      createdAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ ok: true, alreadyJoined: false, token });
  } catch (err) {
    if ((err as { code?: unknown })?.code === ALREADY_EXISTS) {
      return NextResponse.json({ ok: true, alreadyJoined: true });
    }
    console.error("Waitlist signup failed:", err);
    return bad("Something went wrong. Please try again.", 500);
  }
}

/** Save the optional follow-up answers. Requires the token returned at signup. */
export async function PATCH(req: NextRequest) {
  const body = await readJson(req);
  if (!body) return bad("Invalid request.");

  const email = normalizeEmail(body.email);
  const token = typeof body.token === "string" ? body.token : "";
  if (!email || !token) return bad("Invalid request.");

  const role = ROLES.find((r) => r === body.role) ?? null;
  const interests = Array.isArray(body.interests)
    ? INTERESTS.filter((i) => (body.interests as unknown[]).includes(i))
    : [];

  try {
    const ref = adminDb().collection("waitlist").doc(email);
    const snap = await ref.get();
    if (!snap.exists || snap.get("surveyToken") !== token) return bad("Invalid request.", 403);
    await ref.update({ role, interests, surveyAt: FieldValue.serverTimestamp() });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Waitlist survey failed:", err);
    return bad("Something went wrong. Please try again.", 500);
  }
}
