
import { NextRequest, NextResponse } from 'next/server';
import * as admin from 'firebase-admin';

// Check if the service account credentials are available
if (!process.env.SERVICE_ACCOUNT_CREDENTIALS) {
    throw new Error("The SERVICE_ACCOUNT_CREDENTIALS environment variable is not set.");
}

// Parse the service account credentials from the environment variable
const serviceAccount = JSON.parse(process.env.SERVICE_ACCOUNT_CREDENTIALS);

// Initialize the app if it's not already initialized
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// UID of the user to make an admin
const ADMIN_UID = 'iJAWmhqpMrUalLMNpE0R4hGYdV93';

export async function GET(req: NextRequest) {
  try {
    // Set custom user claims on this UID.
    await admin.auth().setCustomUserClaims(ADMIN_UID, { admin: true });

    // The new custom claims will propagate to the user's ID token the
    // next time a new one is minted.
    return NextResponse.json({
        status: 'success',
        message: `Admin claim set for user ${ADMIN_UID}`
    });
  } catch (error: any) {
    console.error('Error setting custom claims:', error);
    return NextResponse.json({
      status: 'error',
      message: error.message
    }, { status: 500 });
  }
}
