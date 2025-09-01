

import { initializeApp, getApp, getApps, deleteApp, FirebaseApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot, query, where, getDocs, deleteDoc, updateDoc, limit, serverTimestamp, collectionGroup, writeBatch, initializeFirestore } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { getStorage, ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { z } from 'zod';
import { enableIndexedDbPersistence } from "firebase/firestore";


// =================================================================
// Zod Schemas for Data Validation
// =================================================================

const auditSchema = z.object({
  createdAt: z.any().optional(),
  createdBy: z.object({ uid: z.string(), email: z.string().nullable() }).optional(),
  updatedAt: z.any().optional(),
  updatedBy: z.object({ uid: z.string(), email: z.string().nullable() }).optional(),
  deletedAt: z.any().optional(),
  deletedBy: z.object({ uid: z.string(), email: z.string().nullable() }).optional(),
  revision: z.number().optional(),
  appVersion: z.string().optional(),
  deviceId: z.string().optional()
});

const survey1MskSchema = z.object({
  zonas: z.array(z.object({
    qA: z.string(), qB: z.string(), qC: z.string(), qD: z.string(), qE: z.string()
  })),
  scoreTotal: z.number().optional()
});

const survey2BipedSchema = z.object({
  bipedestacion: z.string({required_error: "Debe seleccionar una opción"}).min(1, "Debe seleccionar una opción"),
  postura: z.string({required_error: "Debe seleccionar una opción"}).min(1, "Debe seleccionar una opción"),
  superficie: z.string({required_error: "Debe seleccionar una opción"}).min(1, "Debe seleccionar una opción"),
  calzado: z.string({required_error: "Debe seleccionar una opción"}).min(1, "Debe seleccionar una opción"),
  espacio: z.string({required_error: "Debe seleccionar una opción"}).min(1, "Debe seleccionar una opción"),
  malestares: z.string({required_error: "Debe seleccionar una opción"}).min(1, "Debe seleccionar una opción"),
  pausas: z.string({required_error: "Debe seleccionar una opción"}).min(1, "Debe seleccionar una opción"),
  scoreTotal: z.number().optional(),
  categoria: z.string().optional()
});

export const formSchema = z.object({
  id: z.string().optional(),
  companyId: z.string({ required_error: "Debe seleccionar una empresa."}).min(1, "Debe seleccionar una empresa."),
  
  context: z.object({
    companyName: z.string(),
    area: z.string({ required_error: "Debe seleccionar un área de trabajo."}).min(1, "Debe seleccionar un área de trabajo."),
  }),
  
  subject: z.object({
    asociado: z.string({ required_error: "El nombre del asociado es requerido."}).min(2, "El nombre del asociado debe tener al menos 2 caracteres."),
    puesto: z.string({ required_error: "El puesto de trabajo es requerido."}).min(2, "El puesto debe tener al menos 2 caracteres."),
    genero: z.string({required_error: "Debe seleccionar un género."}).min(1, "Debe seleccionar un género."),
    edad: z.coerce.number({ required_error: "La edad es requerida." }).min(18, "La edad debe ser mayor a 18.").max(100),
    peso: z.coerce.number().min(0).optional().default(0),
    talla: z.coerce.number().min(0).max(2.5).optional().default(0),
    tiempoPuesto: z.object({
      valor: z.coerce.number({ required_error: "El tiempo en el puesto es requerido." }).min(1, "El tiempo en el puesto debe ser al menos 1."),
      unidad: z.string({ required_error: "Debe seleccionar una unidad." }).min(1, "Debe seleccionar una unidad."),
    }),
    tiempoEmpresa: z.object({
      valor: z.coerce.number({ required_error: "El tiempo en la empresa es requerido." }).min(1, "El tiempo en la empresa debe ser al menos 1."),
      unidad: z.string({ required_error: "Debe seleccionar una unidad." }).min(1, "Debe seleccionar una unidad."),
    }),
  }),

  risks: z.object({
    tipoCargaFisica: z.array(z.string()).min(1, "Debe añadir al menos una actividad física."),
    tipoRiesgo: z.array(z.string()).optional(),
    enfermedades: z.array(z.string()).optional(),
  }),

  media: z.object({
    fotoAsociado: z.string().optional(),
    fotoArea: z.string().optional(),
  }),

  survey1_msk: survey1MskSchema,
  survey2_biped: survey2BipedSchema,
  
  state: z.enum(["active", "deleted"]).default("active"),
  audit: auditSchema,
});


// This is the type that will be used in the application components
export type FormValues = z.infer<typeof formSchema> & {
    id: string;
    audit: {
        createdAt?: any;
        createdBy?: { uid: string; email: string | null };
        updatedAt?: any;
        updatedBy?: { uid:string; email: string | null };
        deletedAt?: any;
        deletedBy?: { uid:string; email: string | null };
    }
};


export interface Company {
  id: string;
  name: string;
  areas: string[];
}

export const USER_ROLES = ['admin', 'capturista', 'doctor'] as const;
export type UserRole = typeof USER_ROLES[number];

export interface AppUser {
  uid: string;
  name: string;
  email: string | null;
  role: UserRole;
  companyIds: string[];
}


const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};


const ADMIN_UID = 'iJAWmhqpMrUalLMNpE0R4hGYdV93';

class FirebaseManager {
  app: FirebaseApp;
  auth: any;
  firestore: any;
  storage: any;

  constructor() {
    this.app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    this.auth = getAuth(this.app);
    
    // Correct way to initialize Firestore with offline persistence
    this.firestore = getFirestore(this.app);
    try {
      enableIndexedDbPersistence(this.firestore)
        .then(() => console.log("Persistencia offline habilitada."))
        .catch((err) => {
          if (err.code == 'failed-precondition') {
            console.log("La persistencia offline ya está habilitada en otra pestaña.");
          } else if (err.code == 'unimplemented') {
            console.log("Este navegador no soporta la persistencia offline.");
          }
        });
    } catch (e) {
      console.error("Error al habilitar la persistencia de Firestore:", e);
    }
    
    this.storage = getStorage(this.app);
  }

  // --- Auth Methods ---
  onAuthStateChanged(callback: (user: AppUser | null) => void) {
    return onAuthStateChanged(this.auth, async (firebaseUser) => {
      if (!firebaseUser) {
        callback(null);
        return;
      }
      
      const userProfile = await this.getUserProfile(firebaseUser.uid);
      
      if (userProfile) {
        callback(userProfile);
      } else {
        callback(null);
      }
    });
  }

  getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  async getUserProfile(uid: string): Promise<AppUser | null> {
    const userDocRef = doc(this.firestore, 'users', uid);
    try {
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            // Handle admin override
            const role = uid === ADMIN_UID ? 'admin' : userData.role;
            return {
                uid,
                name: userData.name || '',
                email: userData.email || null,
                role: role || 'capturista', // Default role if not set
                companyIds: userData.companyIds || [],
            };
        }
        // If profile doesn't exist, create one for the admin user automatically
        if (uid === ADMIN_UID) {
            const adminUser = this.auth.currentUser;
            const adminProfile: AppUser = {
                uid: ADMIN_UID,
                name: "Administrador del Sistema",
                email: adminUser?.email || "admin@selmedica.com",
                role: 'admin',
                companyIds: []
            };
            await setDoc(userDocRef, { 
                name: adminProfile.name,
                email: adminProfile.email,
                role: adminProfile.role,
                companyIds: adminProfile.companyIds
            });
            return adminProfile;
        }
        console.warn(`User profile not found for UID: ${uid}`);
        return null;
    } catch(e) {
        console.error("Error getting user profile:", e);
        return null;
    }
  }
  
  signIn(email:string, password:string){
      return signInWithEmailAndPassword(this.auth, email, password);
  }

  async createUser(name: string, email: string, password: string, role: UserRole, companyIds: string[]): Promise<string> {
    // This method of creating a user in a secondary app instance is a common workaround for not having a backend.
    const secondaryAppName = `secondary-auth-${Date.now()}`;
    const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);

    try {
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        const uid = userCredential.user.uid;
        
        // Now, save the user's profile with the specified role in Firestore.
        const userRef = doc(this.firestore, 'users', uid);
        await setDoc(userRef, { uid, name, email, role, companyIds });
        return uid;
    } catch(error) {
        console.error("Error creating user:", error);
        throw error;
    } finally {
        // Clean up the secondary app instance.
        await signOut(secondaryAuth);
        await deleteApp(secondaryApp).catch(e => console.error("Failed to delete secondary app", e));
    }
  }

  async updateUser(uid: string, data: Partial<Omit<AppUser, 'uid' | 'email'>>) {
    const userRef = doc(this.firestore, 'users', uid);
    await updateDoc(userRef, data);
  }

  async deleteUser(userToDelete: AppUser) {
    if (!userToDelete || !userToDelete.uid) {
        throw new Error("Invalid user provided for deletion.");
    }
    // This only deletes the Firestore record. Deleting from Firebase Auth requires a backend function (for security).
    console.warn(`Deleting user ${userToDelete.uid} from Firestore. Auth user record still exists.`);
    await deleteDoc(doc(this.firestore, 'users', userToDelete.uid));
  }


  signOut() {
    return signOut(this.auth);
  }

  onUsers(callback: (users: AppUser[], error?: string) => void) {
      const q = query(collection(this.firestore, 'users'));
      return onSnapshot(q, (snapshot) => {
          const users = snapshot.docs.map(doc => doc.data() as AppUser);
          callback(users.filter(user => user.uid !== ADMIN_UID));
      }, (error) => {
        console.error("Error fetching users:", error);
        callback([], error.message);
      });
  }


  // --- Company Methods ---
  onCompanies(callback: (companies: Company[]) => void, user: AppUser | null) {
      if (!user) {
        callback([]);
        return () => {};
      }
      
      const q = query(collection(this.firestore, 'companies'));

      return onSnapshot(q, (snapshot) => {
          const companies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company));
          // Admin and Doctor roles can see all companies
          if (user.role === 'admin' || user.role === 'doctor') {
              callback(companies); 
          } else {
              // Other roles (like 'capturista') can only see their assigned companies
              const userCompanyIds = user.companyIds || [];
              const filteredCompanies = companies.filter(c => userCompanyIds.includes(c.id));
              callback(filteredCompanies);
          }
      }, (error) => {
          console.error("Error in onCompanies snapshot listener:", error);
          callback([]);
      });
  }

  async addCompany(name: string, areas?: string[]): Promise<Company | null> {
    try {
      const companyRef = doc(collection(this.firestore, 'companies'));
      const newCompanyData = { name, areas: areas || [] };
      await setDoc(companyRef, newCompanyData);
      return { id: companyRef.id, ...newCompanyData };
    } catch (error) {
      console.error("Error adding company:", error);
      throw error;
    }
  }

  async updateCompany(id: string, data: Partial<Company>) {
      const companyRef = doc(this.firestore, 'companies', id);
      const updateData = { ...data };
      if ('id' in updateData) {
        delete updateData.id;
      }
      await updateDoc(companyRef, updateData);
  }

  async deleteCompany(id: string) {
    const hasSurveys = await this.companyHasSurveys(id);
    if (hasSurveys) {
        throw new Error("No se puede eliminar una empresa que ya tiene encuestas registradas.");
    }
    await deleteDoc(doc(this.firestore, 'companies', id));
  }
  
  async companyHasSurveys(companyId: string): Promise<boolean> {
      const surveysColRef = collection(this.firestore, 'companies', companyId, 'surveys');
      const q = query(surveysColRef, where("state", "==", "active"), limit(1));
      const snapshot = await getDocs(q);
      return !snapshot.empty;
  }
  
  // --- Survey Methods ---
  onSurveys(companyId: string, callback: (records: FormValues[]) => void) {
    if (!companyId) {
        callback([]);
        return () => {};
    }
    const surveysColRef = collection(this.firestore, 'companies', companyId, 'surveys');
    const q = query(surveysColRef, where("state", "==", "active"));

    return onSnapshot(q, (snapshot) => {
        const records = snapshot.docs.map(d => {
            const data = d.data();
            return {
                ...data,
                id: d.id,
                companyId,
            } as FormValues;
        });
        callback(records);
    }, (error) => {
        console.error("Error fetching surveys:", error);
        callback([]);
    });
  }

  async getAllSurveys(): Promise<FormValues[]> {
      const surveysQuery = query(collectionGroup(this.firestore, 'surveys'), where("state", "==", "active"));
      const snapshot = await getDocs(surveysQuery);
      return snapshot.docs.map(d => {
          const companyId = d.ref.parent.parent?.id ?? 'unknown';
          const data = d.data();
          return { 
              ...data, 
              id: d.id, 
              companyId,
          } as FormValues
      });
  }

  private async uploadImage(base64: string, path: string): Promise<string> {
    if (!base64 || !base64.startsWith('data:image')) return base64; 
    const storageRef = ref(this.storage, path);
    await uploadString(storageRef, base64, 'data_url');
    return getDownloadURL(storageRef);
  }

  private async deleteImage(url: string) {
      if (!url || !url.includes('firebasestorage')) return;
      try {
        const storageRef = ref(this.storage, url);
        await deleteObject(storageRef);
      } catch (error: any) {
        if (error.code === 'storage/object-not-found') {
            console.log("Image to delete was not found, skipping.");
        } else {
            console.error("Error deleting image:", error);
        }
      }
  }

  async saveSurvey(data: any, isEditing: boolean) {
    const validatedData = formSchema.parse(data);
    const { companyId } = validatedData;
    const currentUser = this.getCurrentUser();
    if (!currentUser) throw new Error("Usuario no autenticado.");

    const surveyDocRef = validatedData.id 
        ? doc(this.firestore, 'companies', companyId, 'surveys', validatedData.id) 
        : doc(collection(this.firestore, 'companies', companyId, 'surveys'));
    
    const docId = surveyDocRef.id;

    // Handle image uploads
    if (validatedData.media.fotoAsociado && validatedData.media.fotoAsociado.startsWith('data:image')) {
        const path = `empresas/${companyId}/surveys/${docId}/media/asociado_${Date.now()}.jpg`;
        validatedData.media.fotoAsociado = await this.uploadImage(validatedData.media.fotoAsociado, path);
    }
    if (validatedData.media.fotoArea && validatedData.media.fotoArea.startsWith('data:image')) {
        const path = `empresas/${companyId}/surveys/${docId}/media/area_${Date.now()}.jpg`;
        validatedData.media.fotoArea = await this.uploadImage(validatedData.media.fotoArea, path);
    }

    if (isEditing) {
        const updatePayload: { [key: string]: any } = {
            ...validatedData,
            'audit.updatedAt': serverTimestamp(),
            'audit.updatedBy': { uid: currentUser.uid, email: currentUser.email },
            'audit.revision': (data.audit?.revision || 0) + 1
        };
        delete updatePayload.id;
        delete updatePayload.companyId;
        delete updatePayload.audit.createdAt; // Prevent overwriting
        delete updatePayload.audit.createdBy;

        await updateDoc(surveyDocRef, updatePayload);
    } else {
        const newPayload = {
            ...validatedData,
            id: docId,
            state: 'active',
            audit: {
                ...validatedData.audit,
                createdAt: serverTimestamp(),
                createdBy: { uid: currentUser.uid, email: currentUser.email },
                revision: 1
            },
        };
        delete newPayload.companyId;
        
        await setDoc(surveyDocRef, newPayload);
    }
    return docId;
  }
  
  async getSurveyById(id: string, companyId: string): Promise<FormValues | null> {
      if (!companyId || !id) return null;
      const docRef = doc(this.firestore, 'companies', companyId, 'surveys', id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
          const data = docSnap.data();
          return { 
              ...data, 
              id: docSnap.id, 
              companyId,
            } as FormValues;
      }
      return null;
  }

  async deleteSurvey(companyId: string, surveyId: string) {
      if (!companyId || !surveyId) return;
      const currentUser = this.getCurrentUser();
      if (!currentUser) throw new Error("Usuario no autenticado.");

      const surveyRef = doc(this.firestore, 'companies', companyId, 'surveys', surveyId);
      
      const updatePayload = {
          state: "deleted",
          "audit.deletedAt": serverTimestamp(),
          "audit.deletedBy": { uid: currentUser.uid, email: currentUser.email }
      };

      await updateDoc(surveyRef, updatePayload);
  }

  // --- Seeding Method ---
  async seedDatabase() {
    const currentUser = this.getCurrentUser();
    if (!currentUser) throw new Error("Authentication required to seed database.");

    const batch = writeBatch(this.firestore);

    const companies = [
      { name: "Alpha Logistics", areas: ["Almacén", "Distribución", "Oficinas", "Transporte"] },
      { name: "Beta Manufacturing", areas: ["Línea de Ensamblaje", "Control de Calidad", "Mantenimiento", "Laboratorio"] },
      { name: "Gamma Health Services", areas: ["Recepción", "Consultorios", "Área de Muestras", "Administración"] },
    ];

    for (const companyData of companies) {
      const companyRef = doc(collection(this.firestore, 'companies'));
      batch.set(companyRef, companyData);

      const firstNames = ["Carlos", "Mariana", "Juan", "Ana", "Luis", "Sofía"];
      const lastNames = ["García", "Rodríguez", "Pérez", "Sánchez", "Gómez", "López"];
      const puestos = ["Operador", "Supervisor", "Técnico", "Analista", "Asistente"];
      const generos = ["masculino", "femenino"];

      for (let i = 0; i < 5; i++) {
        const surveyRef = doc(collection(this.firestore, 'companies', companyRef.id, 'surveys'));
        const surveyData = {
          state: "active",
          context: {
            companyName: companyData.name,
            area: companyData.areas[Math.floor(Math.random() * companyData.areas.length)],
          },
          subject: {
            asociado: `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`,
            puesto: puestos[Math.floor(Math.random() * puestos.length)],
            genero: generos[Math.floor(Math.random() * generos.length)],
            edad: Math.floor(Math.random() * 40) + 20,
            peso: Math.floor(Math.random() * 40) + 60,
            talla: parseFloat((Math.random() * 0.4 + 1.5).toFixed(2)),
            tiempoPuesto: { valor: Math.floor(Math.random() * 10) + 1, unidad: 'años' },
            tiempoEmpresa: { valor: Math.floor(Math.random() * 15) + 1, unidad: 'años' },
          },
          risks: {
            tipoCargaFisica: [Math.random() > 0.5 ? "Levantar objetos" : "Empujar"],
            tipoRiesgo: [Math.random() > 0.5 ? "Ruido" : "Iluminación"],
            enfermedades: [],
          },
          media: { fotoAsociado: '', fotoArea: '' },
          survey1_msk: {
            zonas: Array(9).fill(0).map(() => ({
              qA: Math.random() > 0.7 ? "si" : "no",
              qB: Math.random() > 0.8 ? "si" : "no",
              qC: Math.random() > 0.9 ? "si" : "no",
              qD: Math.random() > 0.9 ? "si" : "no",
              qE: Math.random() > 0.95 ? "si" : "no",
            })),
          },
          survey2_biped: {
            bipedestacion: String(Math.floor(Math.random() * 3) + 1),
            postura: String(Math.floor(Math.random() * 3) + 1),
            superficie: String(Math.floor(Math.random() * 3) + 1),
            calzado: String(Math.floor(Math.random() * 3) + 1),
            espacio: String(Math.floor(Math.random() * 3) + 1),
            malestares: String(Math.floor(Math.random() * 3) + 1),
            pausas: String(Math.floor(Math.random() * 3) + 1),
          },
          audit: {
            createdAt: serverTimestamp(),
            createdBy: { uid: currentUser.uid, email: currentUser.email },
            revision: 1,
          },
        };
        batch.set(surveyRef, surveyData);
      }
    }

    await batch.commit();
  }
}

export const firebaseManager = new FirebaseManager();

    
    
    