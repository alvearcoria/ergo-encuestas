// src/lib/firebase-manager.ts
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, onSnapshot, query, where, getDocs, deleteDoc, writeBatch } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { getStorage, ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { z } from 'zod';
import type { User as FirebaseUser } from 'firebase/auth';

// Zod Schema (debe ser idéntico al del formulario)
const formSchema = z.object({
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

export interface AppUser {
  uid: string;
  email: string | null;
  role: 'admin' | 'capturista';
  companyId?: string;
  companyName?: string;
}

// NOTE: This firebaseConfig will be populated by the environment
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};


class FirebaseManager {
  auth;
  firestore;
  storage;

  constructor() {
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    this.auth = getAuth(app);
    this.firestore = getFirestore(app);
    this.storage = getStorage(app);
  }

  // --- Auth Methods ---
  onAuthStateChanged(callback: (user: AppUser | null) => void) {
    return onAuthStateChanged(this.auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await this.getUserProfile(firebaseUser.uid);
        callback(userDoc);
      } else {
        callback(null);
      }
    });
  }

  async getUserProfile(uid: string): Promise<AppUser | null> {
    try {
      const userDocRef = doc(this.firestore, 'users', uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        // If user is a capturista, get their company name
        if (userData.role === 'capturista' && userData.companyId) {
            const companyDocRef = doc(this.firestore, 'companies', userData.companyId);
            const companyDocSnap = await getDoc(companyDocRef);
            if(companyDocSnap.exists()){
                userData.companyName = companyDocSnap.data().name;
            }
        }
        return userData as AppUser;
      }
      return null;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      return null;
    }
  }
  
  signIn(email:string, password:string){
      return signInWithEmailAndPassword(this.auth, email, password);
  }

  signOut() {
    return signOut(this.auth);
  }

  // --- Company Methods ---
  
  onCompanies(callback: (companies: Company[]) => void, user: AppUser | null) {
      if (!user) return () => {};
      let q;
      if (user.role === 'admin') {
          q = query(collection(this.firestore, 'companies'));
      } else {
        callback([]);
        return () => {};
      }

      return onSnapshot(q, (snapshot) => {
          const companies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company));
          callback(companies);
      });
  }

  async addCompany(name: string): Promise<Company | null> {
    try {
      const companyRef = await addDoc(collection(this.firestore, 'companies'), { name });
      const newCompany: Company = { id: companyRef.id, name };
      // The document now has the ID, so we set it explicitly
      await setDoc(doc(this.firestore, 'companies', companyRef.id), { name });
      return newCompany;
    } catch (error) {
      console.error("Error adding company:", error);
      return null;
    }
  }

  async deleteCompany(id: string) {
    // This should be a cloud function for security, but for now:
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
    });
  }

  async getSurveysForCompany(companyId: string): Promise<FormValues[]> {
      const q = query(collection(this.firestore, 'surveys'), where('companyId', '==', companyId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ ...d.data(), id: d.id } as FormValues));
  }

  async getAllSurveys(): Promise<FormValues[]> {
      const snapshot = await getDocs(collection(this.firestore, 'surveys'));
      return snapshot.docs.map(d => ({ ...d.data(), id: d.id } as FormValues));
  }

  private async uploadImage(base64: string, path: string): Promise<string> {
    if (!base64 || !base64.startsWith('data:image')) return base64; // It might be empty or already a URL
    const storageRef = ref(this.storage, path);
    await uploadString(storageRef, base64, 'data_url');
    return getDownloadURL(storageRef);
  }

  private async deleteImage(url: string) {
      if (!url || !url.includes('firebasestorage')) return;
      try {
        const storageRef = ref(this.storage, url);
        await deleteObject(storageRef);
      } catch (error) {
          console.error("Error deleting image, it might not exist:", error);
      }
  }

  async saveSurvey(data: FormValues, isEditing: boolean) {
    const validatedData = formSchema.parse(data);
    const docId = validatedData.id || doc(collection(this.firestore, 'surveys')).id;

    // Handle images
    if (validatedData.fotoAsociado) {
      const path = `surveys/${validatedData.companyId}/${docId}-asociado.jpg`;
      validatedData.fotoAsociado = await this.uploadImage(validatedData.fotoAsociado, path);
    }
    if (validatedData.fotoArea) {
      const path = `surveys/${validatedData.companyId}/${docId}-area.jpg`;
      validatedData.fotoArea = await this.uploadImage(validatedData.fotoArea, path);
    }
    
    const surveyRef = doc(this.firestore, 'surveys', docId);

    if (isEditing) {
      await setDoc(surveyRef, validatedData, { merge: true });
      return validatedData.id;
    } else {
      validatedData.id = docId;
      await setDoc(surveyRef, validatedData);
      return docId;
    }
  }

  async deleteSurvey(id: string, fotoAsociado?: string, fotoArea?: string) {
      if(fotoAsociado) await this.deleteImage(fotoAsociado);
      if(fotoArea) await this.deleteImage(fotoArea);
      await deleteDoc(doc(this.firestore, 'surveys', id));
  }
  
  // --- Migration Method ---
  
  async migrateFromLocalStorage(companyId: string, companyName: string) {
    const localData = localStorage.getItem('healthSurveyRecords');
    if (!localData) {
      alert('No hay datos en localStorage para migrar.');
      return;
    }
    
    const records: Omit<FormValues, 'companyId' | 'empresa'>[] = JSON.parse(localData);
    if (!records.length) {
      alert('No hay registros para migrar.');
      return;
    }

    const batch = writeBatch(this.firestore);
    alert(`Iniciando migración de ${records.length} registros. Este proceso puede tardar...`);

    for (const record of records) {
        const newSurveyRef = doc(collection(this.firestore, 'surveys'));
        
        let fotoAsociadoUrl = record.fotoAsociado;
        if (fotoAsociadoUrl && fotoAsociadoUrl.startsWith('data:image')) {
            const path = `surveys/${companyId}/${newSurveyRef.id}-asociado.jpg`;
            fotoAsociadoUrl = await this.uploadImage(fotoAsociadoUrl, path);
        }

        let fotoAreaUrl = record.fotoArea;
        if (fotoAreaUrl && fotoAreaUrl.startsWith('data:image')) {
            const path = `surveys/${companyId}/${newSurveyRef.id}-area.jpg`;
            fotoAreaUrl = await this.uploadImage(fotoAreaUrl, path);
        }

        const newRecord: FormValues = {
          ...record,
          id: newSurveyRef.id,
          companyId: companyId,
          empresa: companyName,
          fotoAsociado: fotoAsociadoUrl,
          fotoArea: fotoAreaUrl,
        };
        batch.set(newSurveyRef, newRecord);
    }
    
    await batch.commit();
    
    // Clear local storage after successful migration
    localStorage.removeItem('healthSurveyRecords');
    localStorage.removeItem('healthSurveyCompanies');

    alert(`¡Migración completada! Se han migrado ${records.length} registros a la empresa ${companyName}.`);
  }
}

export const firebaseManager = new FirebaseManager();
