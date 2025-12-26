import { initializeApp, getApps, App, getAdminApp } from 'firebase-admin/app';
import { credential } from 'firebase-admin';
import { config } from 'dotenv';

// Carrega as variáveis de ambiente do arquivo .env
config();

// This function initializes the Firebase Admin SDK.
// It ensures that initialization only happens once.
export function initializeAdminApp() {
  // If the admin app is already initialized, just return.
  if (getApps().some(app => app.name === 'admin')) {
    return;
  }

  // When deployed to Firebase App Hosting, environment variables are automatically set.
  // The SDK can initialize without explicit credentials.
  if (process.env.FIREBASE_CONFIG && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    initializeApp(undefined, 'admin');
    return;
  }

  // For local development, it falls back to using the service account key
  // from the environment variables.
  try {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (!serviceAccountString) {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY environment variable not set. API routes will not work locally. Please add it to your .env file.");
    }
    const serviceAccount = JSON.parse(serviceAccountString);
    initializeApp({
      credential: credential.cert(serviceAccount)
    }, 'admin');
  } catch (error) {
    console.error("Failed to initialize Firebase Admin SDK:", error);
    // This will cause API routes that use the admin SDK to fail.
  }
}
