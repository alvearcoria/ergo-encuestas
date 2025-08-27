import { NextRequest, NextResponse } from 'next/server';
import * as admin from 'firebase-admin';

// Import the service account key directly
import serviceAccount from '../../../../serviceAccountKey.json';

// Initialize the app if it's not already initialized
if (!admin.apps.length) {
  admin.initializeApp({
    // Cast the imported JSON to the correct type
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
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
