
import { initializeApp, getApp, getApps, deleteApp, FirebaseApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot, query, where, getDocs, deleteDoc, updateDoc } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { getStorage, ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { z } from 'zod';

// Zod Schema (debe ser idéntico al del formulario)
export const formSchema = z.object({
  id: z.string().optional(),
  companyId: z.string().min(1, "ID de empresa es requerido"),
  empresa: z.string().min(1, "Empresa es requerida"),
  asociado: z.string().min(1, "Nombre del asociado es requerido"),
  edad: z.coerce.number().min(18, "Edad debe ser mayor a 18").max(100),
  genero: z.string().min(1, "Género es requerido"),
  peso: z.coerce.number().min(30, "Peso inválido"),
  talla: z.coerce.number().min(1, "Talla inválida").max(2.5),
  puesto: z.string().min(1, "Puesto es requerido"),
  tiempoPuesto: z.coerce.number().min(0),
  tiempoEmpresa: z.coerce.number().min(0),
  area: z.string().min(1, "Área es requerida"),
  fotoAsociado: z.string().optional(),
  fotoArea: z.string().optional(),
  tipoCargaFisica: z.array(z.string()).optional(),
  tipoRiesgo: z.array(z.string()).optional(),
  enfermedades: z.array(z.string()).optional(),
  survey1: z.array(z.object({
    qA: z.string(), qB: z.string(), qC: z.string(), qD: z.string(), qE: z.string()
  })),
  survey2: z.object({
    bipedestacion: z.string().min(1), postura: z.string().min(1), superficie: z.string().min(1),
    calzado: z.string().min(1), espacio: z.string().min(1), malestares: z.string().min(1), pausas: z.string().min(1)
  })
});

export type FormValues = z.infer<typeof formSchema>;

export interface Company {
  id: string;
  name: string;
}

export const permissionSchema = z.object({
  canCreateSurvey: z.boolean().default(true),
  canReadRecords: z.boolean().default(true),
  canUpdateRecords: z.boolean().default(false),
  canDeleteRecords: z.boolean().default(false),
  canExportData: z.boolean().default(false),
});

export type Permissions = z.infer<typeof permissionSchema>;

export interface AppUser {
  uid: string;
  name: string;
  email: string | null;
  role: 'admin' | 'capturista';
  companyIds: string[];
  permissions: Permissions;
}


const firebaseConfig = {
  "projectId": "worksight-health",
  "appId": "1:985656266124:web:6d01ec364db2c135f61aa9",
  "storageBucket": "worksight-health.appspot.com",
  "apiKey": "AIzaSyDAityxmske2huVqGqy0-eW24RXzw87A6A",
  "authDomain": "worksight-health.firebaseapp.com",
  "messagingSenderId": "985656266124"
};

// --- UID del administrador de la aplicación ---
const ADMIN_UID = 'iJAWmhqpMrUalLMNpE0R4hGYdV93';

class FirebaseManager {
  app: FirebaseApp;
  auth;
  firestore;
  storage;

  constructor() {
    this.app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    this.auth = getAuth(this.app);
    this.firestore = getFirestore(this.app);
    this.storage = getStorage(this.app);
  }

  // --- Auth Methods ---
  onAuthStateChanged(callback: (user: AppUser | null) => void) {
    return onAuthStateChanged(this.auth, async (firebaseUser) => {
      if (!firebaseUser) {
        callback(null);
        return;
      }
      
      // Si el UID es el del admin, dale todos los permisos sin consultar Firestore.
      if (firebaseUser.uid === ADMIN_UID) {
        callback({
          uid: firebaseUser.uid,
          name: "Administrador",
          email: firebaseUser.email,
          role: 'admin',
          companyIds: [], // El admin tiene acceso a todas
          permissions: {
              canCreateSurvey: true,
              canReadRecords: true,
              canUpdateRecords: true,
              canDeleteRecords: true,
              canExportData: true,
          }
        });
        return;
      }
      
      // Para otros usuarios, consulta su perfil en Firestore.
      const userProfile = await this.getUserProfile(firebaseUser.uid);
      if (userProfile) {
        callback(userProfile);
      } else {
        // This case can happen briefly if a user is created but their Firestore doc isn't ready.
        // It's better to treat them as logged out than to show an error.
        callback(null);
      }
    });
  }

  async getUserProfile(uid: string): Promise<AppUser | null> {
    const userDocRef = doc(this.firestore, 'users', uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        return {
            uid,
            name: userData.name || '',
            email: userData.email || null,
            role: userData.role || 'capturista',
            companyIds: userData.companyIds || [],
            permissions: permissionSchema.parse(userData.permissions || {}),
        };
    }
    return null;
  }
  
  signIn(email:string, password:string){
      return signInWithEmailAndPassword(this.auth, email, password);
  }

  async createUser(name: string, email: string, password: string, role: 'capturista', companyIds: string[], permissions: Permissions): Promise<string> {
    // We create a temporary, secondary app to create the user.
    // This prevents the current admin's session from being overwritten.
    const secondaryAppName = `secondary-auth-${Date.now()}`;
    const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);

    try {
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        const uid = userCredential.user.uid;
        
        // Now, using the main app's authenticated instance, create the user profile in Firestore.
        const userRef = doc(this.firestore, 'users', uid);
        await setDoc(userRef, {
          uid,
          name,
          email,
          role,
          companyIds,
          permissions
        });
    
        return uid;
    } catch(error) {
        console.error("Error creando usuario:", error);
        throw error;
    } finally {
        // Clean up the secondary app
        await signOut(secondaryAuth).catch(e => console.error("Secondary sign out failed", e));
        await deleteApp(secondaryApp).catch(e => console.error("Failed to delete secondary app", e));
    }
  }

  async updateUser(uid: string, data: Partial<Omit<AppUser, 'uid' | 'email' | 'role'>>) {
    const userRef = doc(this.firestore, 'users', uid);
    await updateDoc(userRef, data);
  }

  signOut() {
    return signOut(this.auth);
  }

  // --- User Management (Admin) ---
  onUsers(callback: (users: AppUser[], error?: string) => void) {
      const q = query(collection(this.firestore, 'users'));
      return onSnapshot(q, (snapshot) => {
          const users = snapshot.docs.map(doc => doc.data() as AppUser);
          callback(users);
      }, (error) => {
        console.error("Error fetching users:", error);
        callback([], error.message);
      });
  }

  async deleteUser(user: AppUser) {
    if (!user || !user.uid) {
        throw new Error("Invalid user provided for deletion.");
    }
    // Note: Deleting a user from Firebase Auth is a sensitive operation
    // that should ideally be handled by a backend function for security.
    // This client-side deletion is a simplification.
    
    // First, delete the Firestore document.
    await deleteDoc(doc(this.firestore, 'users', user.uid));
    
    // Then, attempt to delete from auth. This part is tricky from the client
    // and might fail without specific backend logic.
    console.warn(`User ${user.email} deleted from Firestore. Please delete them from the Firebase Authentication console manually.`);
  }


  // --- Company Methods ---
  onCompanies(callback: (companies: Company[]) => void, user: AppUser | null) {
      if (!user) {
        callback([]);
        return () => {};
      }
      
      let q;
      // Admin gets all companies
      if (user.role === 'admin') {
          q = query(collection(this.firestore, 'companies'));
      } 
      // Capturista gets only their assigned companies
      else if (user.role === 'capturista' && user.companyIds && user.companyIds.length > 0) {
          q = query(collection(this.firestore, 'companies'), where('id', 'in', user.companyIds));
      } 
      // If capturista has no companies, return empty
      else {
        callback([]);
        return () => {};
      }

      return onSnapshot(q, (snapshot) => {
          const companies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company));
          callback(companies);
      }, (error) => {
          console.error("Error in onCompanies snapshot listener:", error);
          callback([]);
      });
  }

  async addCompany(name: string): Promise<Company | null> {
    try {
      const companyRef = doc(collection(this.firestore, 'companies'));
      const newCompany: Company = { id: companyRef.id, name };
      await setDoc(companyRef, newCompany);
      return newCompany;
    } catch (error) {
      console.error("Error adding company:", error);
      throw error; // Re-throw to be caught by the UI
    }
  }

  async deleteCompany(id: string) {
    await deleteDoc(doc(this.firestore, 'companies', id));
  }
  
  // --- Survey Methods ---

  onSurveys(companyId: string, callback: (records: FormValues[]) => void) {
    if (!companyId) {
        callback([]);
        return () => {};
    }
    const q = query(collection(this.firestore, 'surveys'), where('companyId', '==', companyId));
    return onSnapshot(q, (snapshot) => {
      const records = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as FormValues));
      callback(records);
    }, (error) => {
        console.error("Error fetching surveys:", error);
        callback([]);
    });
  }

  async getSurveysForCompany(companyId: string): Promise<FormValues[]> {
      if (!companyId) return [];
      const q = query(collection(this.firestore, 'surveys'), where('companyId', '==', companyId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ ...d.data(), id: d.id } as FormValues));
  }

  async getAllSurveys(): Promise<FormValues[]> {
      const snapshot = await getDocs(collection(this.firestore, 'surveys'));
      return snapshot.docs.map(d => ({ ...d.data(), id: d.id } as FormValues));
  }

  private async uploadImage(base64: string, path: string): Promise<string> {
    // If it's already a URL, don't re-upload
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

  async saveSurvey(data: FormValues, isEditing: boolean) {
    const validatedData = formSchema.parse(data);
    const docId = validatedData.id || doc(collection(this.firestore, 'surveys')).id;

    const oldData = isEditing && docId ? await this.getSurveyById(docId, validatedData.companyId) : null;

    if (validatedData.fotoAsociado && validatedData.fotoAsociado !== oldData?.fotoAsociado) {
      const path = `surveys/${validatedData.companyId}/${docId}-asociado.jpg`;
      validatedData.fotoAsociado = await this.uploadImage(validatedData.fotoAsociado, path);
    }
    if (validatedData.fotoArea && validatedData.fotoArea !== oldData?.fotoArea) {
      const path = `surveys/${validatedData.companyId}/${docId}-area.jpg`;
      validatedData.fotoArea = await this.uploadImage(validatedData.fotoArea, path);
    }
    
    const surveyRef = doc(this.firestore, 'surveys', docId);

    if (isEditing) {
      await setDoc(surveyRef, validatedData, { merge: true });
    } else {
      validatedData.id = docId;
      await setDoc(surveyRef, validatedData);
    }
    return docId;
  }
  
  async getSurveyById(id: string, companyId: string): Promise<FormValues | null> {
      if (!companyId || !id) return null;
      const docRef = doc(this.firestore, 'surveys', id);
      const docSnap = await getDoc(docRef);

      // Security check: ensure the fetched record belongs to the expected company
      if (docSnap.exists() && docSnap.data().companyId === companyId) {
          return { ...docSnap.data(), id: docSnap.id } as FormValues;
      }
      return null;
  }


  async deleteSurvey(id: string) {
      if (!id) return;
      const surveyRef = doc(this.firestore, 'surveys', id);
      const surveySnap = await getDoc(surveyRef);
      if(!surveySnap.exists()) return;

      const data = surveySnap.data() as FormValues;
      if(data.fotoAsociado) await this.deleteImage(data.fotoAsociado);
      if(data.fotoArea) await this.deleteImage(data.fotoArea);
      
      await deleteDoc(surveyRef);
  }
}

export const firebaseManager = new FirebaseManager();
