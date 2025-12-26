import { initializeApp, getApps, App } from 'firebase-admin/app';
import { credential } from 'firebase-admin';

let adminApp: App;

export function initializeAdminApp() {
  if (getApps().some(app => app.name === 'admin')) {
    return;
  }

  // Check for environment variables for Vercel/Firebase App Hosting
  if (process.env.FIREBASE_CONFIG && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    adminApp = initializeApp(undefined, 'admin');
  } else {
    // Fallback for local development
    const serviceAccount = JSON.parse(
      process.env.FIREBASE_SERVICE_ACCOUNT_KEY as string
    );
    adminApp = initializeApp({
      credential: credential.cert(serviceAccount)
    }, 'admin');
  }
}
