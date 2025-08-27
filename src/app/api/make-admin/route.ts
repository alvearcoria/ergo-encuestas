
import { NextRequest, NextResponse } from 'next/server';
import * as admin from 'firebase-admin';

// Reconstruir las credenciales desde las variables de entorno
const serviceAccount = {
  projectId: process.env.PROJECT_ID,
  privateKey: process.env.PRIVATE_KEY?.replace(/\\n/g, '\n'), // Reemplazar los saltos de línea escapados
  clientEmail: process.env.CLIENT_EMAIL,
};

// Inicializar la app si no está ya inicializada
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
  });
}

// UID del usuario a convertir en administrador
const ADMIN_UID = 'iJAWmhqpMrUalLMNpE0R4hGYdV93';

export async function GET(req: NextRequest) {
  try {
    // Establecer los claims personalizados en este UID.
    await admin.auth().setCustomUserClaims(ADMIN_UID, { role: 'admin' });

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
