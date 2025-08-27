/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import {onRequest} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

// Initialize the app if it's not already initialized
if (!admin.apps.length) {
  admin.initializeApp();
}

// UID of the user to make an admin
const ADMIN_UID = "iJAWmhqpMrUalLMNpE0R4hGYdV93";

// This function sets the custom claim on the user.
export const makeAdmin = onRequest({cors: true}, async (request, response) => {
  try {
    // Set custom user claims on this UID.
    await admin.auth().setCustomUserClaims(ADMIN_UID, {role: "admin"});
    logger.info(`Admin claim set for user ${ADMIN_UID}`);
    response.json({
      status: "success",
      message: `Admin claim set for user ${ADMIN_UID}`,
    });
  } catch (error: any) {
    logger.error("Error setting custom claims:", error);
    response.status(500).json({
      status: "error",
      message: error.message,
    });
  }
});
