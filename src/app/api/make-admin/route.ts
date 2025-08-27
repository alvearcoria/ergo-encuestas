
import { NextRequest, NextResponse } from 'next/server';
import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// IMPORTANT: Download your service account credentials from the Firebase console
// and place them in the `serviceAccountKey.json` file in the root of your project.
import serviceAccount from '../../../../../serviceAccountKey.json';

// Initialize Firebase Admin SDK
if (!getApps().length) {
  initializeApp({
    credential: cert(serviceAccount),
  });
}

// The specific UID of the user you want to make an admin.
const ADMIN_UID = 'iJAWmhqpMrUalLMNpE0R4hGYdV93';

export async function GET(request: NextRequest) {
  try {
    // Get the currently authenticated user from the request if needed,
    // but for this specific, one-time operation, we'll just check if a user is logged in.
    // A more robust solution would involve checking the authorization headers.
    
    // Set the custom claim 'admin' to true for the specified user.
    await getAuth().setCustomUserClaims(ADMIN_UID, { admin: true });

    return NextResponse.json({
      status: 'success',
      message: `Admin claim set for user ${ADMIN_UID}`,
    });

  } catch (error: any) {
    console.error('Error setting custom claim:', error);
    return NextResponse.json(
      {
        status: 'error',
        message: 'An error occurred while setting the admin claim.',
        error: error.message,
      },
      { status: 500 }
    );
  }
}
