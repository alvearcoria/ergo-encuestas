

import { initializeApp, getApp, getApps, deleteApp, FirebaseApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot, query, where, getDocs, deleteDoc, updateDoc, limit, serverTimestamp, collectionGroup } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User } from 'firebase/auth';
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

export type FormValues = z.infer<typeof formSchema> & {
    // Audit fields
    createdAt?: any; 
    createdBy?: { uid: string; email: string | null };
    updatedAt?: any;
    updatedBy?: { uid: string; email: string | null };
    deletedAt?: any; 
    deletedByUid?: string | null;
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
    "projectId": "worksight-health",
    "appId": "1:985656266124:web:6d01ec364db2c135f61aa9",
    "storageBucket": "worksight-health.appspot.com",
    "apiKey": "AIzaSyDAityxmske2huVqGqy0-eW24RXzw87A6A",
    "authDomain": "worksight-health.firebaseapp.com",
    "messagingSenderId": "985656266124"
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
      
      const userProfile = await this.getUserProfile(firebaseUser.uid);
      
      // The UID check is the definitive source of truth for admin status.
      if (firebaseUser.uid === ADMIN_UID && userProfile) {
        callback({ ...userProfile, role: 'admin' });
      } else {
        callback(userProfile);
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
            return {
                uid,
                name: userData.name || '',
                email: userData.email || null,
                role: userData.role || 'capturista', // Default role
                companyIds: userData.companyIds || [],
            };
        }
        console.warn(`User profile not found for UID: ${uid}. This is expected for the main admin account before its profile is created.`);
        // For admin first login, create the profile
        if (uid === ADMIN_UID) {
            const adminProfile: AppUser = {
                uid: ADMIN_UID,
                name: "Administrador del Sistema",
                email: "admin@sentinel.com",
                role: 'admin',
                companyIds: []
            };
            await setDoc(userDocRef, adminProfile);
            return adminProfile;
        }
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
    const secondaryAppName = `secondary-auth-${Date.now()}`;
    const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);

    try {
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        const uid = userCredential.user.uid;
        
        const userRef = doc(this.firestore, 'users', uid);
        await setDoc(userRef, {
          uid,
          name,
          email,
          role,
          companyIds,
        });
    
        return uid;
    } catch(error) {
        console.error("Error creating user:", error);
        throw error;
    } finally {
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
    // This requires a backend function with admin privileges to delete the user from Firebase Auth.
    // For now, we will only delete from Firestore.
    // WARNING: This leaves an orphaned user in Firebase Authentication.
    console.warn(`Deleting user ${userToDelete.uid} from Firestore. Deleting from Auth requires a backend function.`);
    await deleteDoc(doc(this.firestore, 'users', userToDelete.uid));
  }


  signOut() {
    return signOut(this.auth);
  }

  onUsers(callback: (users: AppUser[], error?: string) => void) {
      const q = query(collection(this.firestore, 'users'));
      return onSnapshot(q, (snapshot) => {
          const users = snapshot.docs.map(doc => doc.data() as AppUser);
          callback(users.filter(user => user.role !== 'admin'));
      }, (error) => {
        console.error("Error fetching users:", error);
        callback([], error.message);
      });
  }


  // --- Company Methods ---
  onCompanies(callback: (companies: Company[]) => void, user: AppUser | null) {
      if (!user || !user.role) {
        console.error("onCompanies called with null or invalid user. No data will be fetched.");
        callback([]);
        return () => {};
      }
      
      const q = query(collection(this.firestore, 'companies'));

      return onSnapshot(q, (snapshot) => {
          const companies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company));
          if (user.role === 'admin' || user.role === 'doctor') {
              callback(companies); 
          } else {
              const userCompanyIds = user.companyIds || [];
              const filteredCompanies = companies.filter(c => userCompanyIds.includes(c.id));
              callback(filteredCompanies);
          }
      }, (error) => {
          console.error("Error in onCompanies snapshot listener:", error);
          callback([]);
      });
  }

  async addCompany(name: string, areas: string[]): Promise<Company | null> {
    try {
      const companyRef = doc(collection(this.firestore, 'companies'));
      const newCompany = { name, areas };
      await setDoc(companyRef, newCompany);
      return { id: companyRef.id, ...newCompany };
    } catch (error) {
      console.error("Error adding company:", error);
      throw error;
    }
  }

  async updateCompany(id: string, data: Partial<Company>) {
      const companyRef = doc(this.firestore, 'companies', id);
      // We remove the ID from the data object as it shouldn't be saved inside the document itself.
      const updateData = { ...data };
      delete updateData.id;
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
      const q = query(surveysColRef, limit(1));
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
    const q = query(surveysColRef);
    return onSnapshot(q, (snapshot) => {
      const records = snapshot.docs.map(d => ({ ...d.data(), id: d.id, companyId } as FormValues));
      callback(records);
    }, (error) => {
        console.error("Error fetching surveys:", error);
        callback([]);
    });
  }

  async getSurveysForCompany(companyId: string): Promise<FormValues[]> {
      if (!companyId) return [];
      const surveysColRef = collection(this.firestore, 'companies', companyId, 'surveys');
      const q = query(surveysColRef);
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ ...d.data(), id: d.id, companyId } as FormValues));
  }

  async getAllSurveys(): Promise<FormValues[]> {
      const surveysQuery = query(collectionGroup(this.firestore, 'surveys'));
      const snapshot = await getDocs(surveysQuery);
      return snapshot.docs.map(d => {
          const companyId = d.ref.parent.parent?.id; // Get companyId from parent collection
          return { ...d.data(), id: d.id, companyId: companyId } as FormValues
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

  async saveSurvey(data: FormValues, isEditing: boolean) {
    const validatedData = formSchema.parse(data);
    const { companyId } = validatedData;
    const currentUser = this.getCurrentUser();

    if (!currentUser) {
        throw new Error("Usuario no autenticado.");
    }

    const surveysColRef = collection(this.firestore, 'companies', companyId, 'surveys');
    const surveyDocRef = validatedData.id ? doc(surveysColRef, validatedData.id) : doc(surveysColRef);
    const docId = surveyDocRef.id;

    if (isEditing) {
        const oldData = await this.getSurveyById(docId, companyId);
        // Handle image updates
        if (validatedData.fotoAsociado && validatedData.fotoAsociado.startsWith('data:image')) {
            if (oldData?.fotoAsociado) await this.deleteImage(oldData.fotoAsociado);
            const path = `companies/${companyId}/surveys/${docId}/media/asociado.jpg`;
            validatedData.fotoAsociado = await this.uploadImage(validatedData.fotoAsociado, path);
        }
        if (validatedData.fotoArea && validatedData.fotoArea.startsWith('data:image')) {
            if (oldData?.fotoArea) await this.deleteImage(oldData.fotoArea);
            const path = `companies/${companyId}/surveys/${docId}/media/area.jpg`;
            validatedData.fotoArea = await this.uploadImage(validatedData.fotoArea, path);
        }
        
        const updateData = {
            ...validatedData,
            updatedAt: serverTimestamp(),
            updatedBy: { uid: currentUser.uid, email: currentUser.email }
        };
        delete updateData.id;
        delete updateData.companyId;

        await updateDoc(surveyDocRef, updateData);

    } else {
         if (validatedData.fotoAsociado && validatedData.fotoAsociado.startsWith('data:image')) {
            const path = `companies/${companyId}/surveys/${docId}/media/asociado.jpg`;
            validatedData.fotoAsociado = await this.uploadImage(validatedData.fotoAsociado, path);
        }
        if (validatedData.fotoArea && validatedData.fotoArea.startsWith('data:image')) {
            const path = `companies/${companyId}/surveys/${docId}/media/area.jpg`;
            validatedData.fotoArea = await this.uploadImage(validatedData.fotoArea, path);
        }

        const newData = {
            ...validatedData,
            id: docId,
            createdAt: serverTimestamp(),
            createdBy: { uid: currentUser.uid, email: currentUser.email }
        };
        delete newData.companyId;

        await setDoc(surveyDocRef, newData);
    }
    return docId;
  }
  
  async getSurveyById(id: string, companyId: string): Promise<FormValues | null> {
      if (!companyId || !id) return null;
      const docRef = doc(this.firestore, 'companies', companyId, 'surveys', id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
          return { ...docSnap.data(), id: docSnap.id, companyId } as FormValues;
      }
      return null;
  }


  async deleteSurvey(companyId: string, surveyId: string) {
      if (!companyId || !surveyId) return;
      const surveyRef = doc(this.firestore, 'companies', companyId, 'surveys', surveyId);
      const surveySnap = await getDoc(surveyRef);
      if(!surveySnap.exists()) return;

      const data = surveySnap.data() as FormValues;
      if(data.fotoAsociado) await this.deleteImage(data.fotoAsociado);
      if(data.fotoArea) await this.deleteImage(data.fotoArea);
      
      await deleteDoc(surveyRef);
  }
}

export const firebaseManager = new FirebaseManager();
