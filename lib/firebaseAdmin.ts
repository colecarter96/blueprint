import { App, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

let adminApp: App | null = null;

function getServiceAccount() {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountJson) {
    try {
      const raw = JSON.parse(serviceAccountJson);
      // Accept both snake_case and camelCase keys
      let projectId = raw.project_id || raw.projectId;
      let clientEmail = raw.client_email || raw.clientEmail;
      let privateKey = raw.private_key || raw.privateKey;
      if (typeof privateKey === "string") {
        // Normalize escaped newlines
        if (privateKey.includes("\\n")) privateKey = privateKey.replace(/\\n/g, "\n");
      }
      if (projectId && clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
      throw new Error("Service account JSON missing required keys");
    } catch (err) {
      throw new Error("FIREBASE_SERVICE_ACCOUNT is not valid JSON");
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (privateKey && privateKey.includes("\\n")) {
    privateKey = privateKey.replace(/\\n/g, "\n");
  }

  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey,
    };
  }

  throw new Error(
    "Firebase Admin credentials not provided. Set FIREBASE_SERVICE_ACCOUNT or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY."
  );
}

export function getAdminApp(): App {
  if (adminApp) return adminApp;
  if (!getApps().length) {
    const svc = getServiceAccount();
    adminApp = initializeApp({
      credential: cert({
        projectId: (svc as any).projectId,
        clientEmail: (svc as any).clientEmail,
        privateKey: (svc as any).privateKey,
      }),
    });
  } else {
    adminApp = getApps()[0] as App;
  }
  return adminApp!;
}

export function adminAuth() {
  return getAuth(getAdminApp());
}

export function adminDb() {
  return getFirestore(getAdminApp());
}

