import 'dotenv/config';

function bool(v) { return !!v; }

const out = {};

out.NEXT_PUBLIC_APP_URL = bool(process.env.NEXT_PUBLIC_APP_URL);
out.STRIPE_PRICE_ID = bool(process.env.STRIPE_PRICE_ID);
out.STRIPE_SECRET_KEY = bool(process.env.STRIPE_SECRET_KEY);
out.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = bool(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
out.STRIPE_WEBHOOK_SECRET = bool(process.env.STRIPE_WEBHOOK_SECRET);

const svc = process.env.FIREBASE_SERVICE_ACCOUNT;
out.FIREBASE_SERVICE_ACCOUNT_present = bool(svc);
if (svc) {
  try {
    const j = JSON.parse(svc);
    const projectId = j.project_id || j.projectId;
    const clientEmail = j.client_email || j.clientEmail;
    const privateKey = j.private_key || j.privateKey;
    out.FIREBASE_SERVICE_ACCOUNT_parse_ok = true;
    out.FIREBASE_SERVICE_ACCOUNT_has_projectId = bool(projectId);
    out.FIREBASE_SERVICE_ACCOUNT_has_clientEmail = bool(clientEmail);
    out.FIREBASE_SERVICE_ACCOUNT_has_privateKey = bool(privateKey);
  } catch (e) {
    out.FIREBASE_SERVICE_ACCOUNT_parse_ok = false;
    out.FIREBASE_SERVICE_ACCOUNT_error = e.message;
  }
}

out.FIREBASE_SPLIT_PRESENT = bool(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);

console.log(JSON.stringify(out, null, 2));

