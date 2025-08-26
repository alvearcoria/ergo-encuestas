"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, updateDoc, deleteDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged, User } from 'firebase/auth';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { User as UserIcon, Building, Briefcase, AreaChart, HeartPulse, Trash2, Edit, Save, FileDown, PlusCircle, X } from 'lucide-react';
import Image from 'next/image';
import Script from 'next/script';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean);

const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
const db = app ? getFirestore(app) : null;
const auth = app ? getAuth(app) : null;

const formSchema = z.object({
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

type FormValues = z.infer<typeof formSchema>;
type SavedRecord = { id: string; data: any };

const zonasCorporales = [
  "Cuello", "Espalda dorsal", "Espalda lumbar", "Hombros y brazos",
  "Codos y antebrazos", "Muñecas y manos", "Caderas, nalgas, muslos",
  "Rodillas y piernas", "Tobillos y pies"
];

const encuesta2Questions = [
  { name: 'bipedestacion', title: 'Tiempo de pie', options: [{ value: '1', label: '≤ 30 min' }, { value: '2', label: '> 30 min y ≤ 1 hora' }, { value: '3', label: '> 1 hora' }] },
  { name: 'postura', title: 'Posibilidad de cambiar postura', options: [{ value: '1', label: 'Frecuente' }, { value: '2', label: 'Algunas veces' }, { value: '3', label: 'No puede' }] },
  { name: 'superficie', title: 'Superficie de trabajo', options: [{ value: '1', label: 'Blanda' }, { value: '2', label: 'Firme' }, { value: '3', label: 'Dura' }] },
  { name: 'calzado', title: 'Calzado utilizado', options: [{ value: '1', label: 'Ergonómico' }, { value: '2', label: 'Aceptable' }, { value: '3', label: 'Inadecuado' }] },
  { name: 'espacio', title: 'Espacio para moverse', options: [{ value: '1', label: 'Amplio' }, { value: '2', label: 'Limitado' }, { value: '3', label: 'Muy reducido' }] },
  { name: 'malestares', title: 'Malestares reportados', options: [{ value: '1', label: 'Ninguno' }, { value: '2', label: 'Ocasional' }, { value: '3', label: 'Frecuente' }] },
  { name: 'pausas', title: 'Pausas', options: [{ value: '1', label: 'Planeadas' }, { value: '2', label: 'No programadas' }, { value: '3', label: 'No tiene' }] },
] as const;


const TagInput = ({ value = [], onChange, placeholder, datalistId, suggestions }: { value: string[], onChange: (val: string[]) => void, placeholder: string, datalistId: string, suggestions: string[] }) => {
  const [inputValue, setInputValue] = useState('');
  const handleAdd = () => {
    if (inputValue && !value.includes(inputValue)) {
      onChange([...value, inputValue]);
    }
    setInputValue('');
  };
  const handleRemove = (tag: string) => onChange(value.filter(t => t !== tag));

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } }}
          list={datalistId}
        />
        <datalist id={datalistId}>
          {suggestions.map(s => <option key={s} value={s} />)}
        </datalist>
        <Button type="button" onClick={handleAdd} variant="outline" size="icon"><PlusCircle className="w-4 h-4" /></Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {value.map(tag => (
          <Badge key={tag} variant="secondary" className="text-sm">
            {tag}
            <button type="button" onClick={() => handleRemove(tag)} className="ml-2 rounded-full hover:bg-destructive/20 p-0.5"><X className="w-3 h-3" /></button>
          </Badge>
        ))}
      </div>
    </div>
  );
};

export function HealthSurveyForm() {
  const [user, setUser] = useState<User | null>(null);
  const [savedRecords, setSavedRecords] = useState<SavedRecord[]>([]);
  const [currentRecordId, setCurrentRecordId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoAreaPreview, setFotoAreaPreview] = useState<string | null>(null);

  const { toast } = useToast();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      empresa: '', asociado: '', genero: '', puesto: '', area: '',
      edad: 18, peso: 70, talla: 1.7, tiempoPuesto: 1, tiempoEmpresa: 1,
      tipoCargaFisica: [], tipoRiesgo: [], enfermedades: [],
      survey1: zonasCorporales.map(() => ({ qA: 'no', qB: 'no', qC: 'no', qD: 'no', qE: 'no' })),
      survey2: { bipedestacion: '', postura: '', superficie: '', calzado: '', espacio: '', malestares: '', pausas: '' },
    },
  });
  const { control, handleSubmit, reset, watch, setValue, formState: { errors } } = form;

  const fetchRecords = useCallback(async (currentUser: User) => {
    if (!db) return;
    try {
      const recordsCollection = collection(db, `users/${currentUser.uid}/surveys`);
      const querySnapshot = await getDocs(recordsCollection);
      const records = querySnapshot.docs.map(doc => ({ id: doc.id, data: doc.data() }));
      setSavedRecords(records);
    } catch (e) {
      console.error("Error fetching records: ", e);
      toast({ title: "Error", description: "No se pudieron cargar los registros.", variant: 'destructive' });
    }
  }, [toast]);

  useEffect(() => {
    if (!auth) { setIsLoading(false); return; }
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        await fetchRecords(currentUser);
        setIsLoading(false);
      } else {
        signInAnonymously(auth).catch((error) => {
          console.error("Anonymous sign-in error", error);
          toast({ title: "Error de autenticación", description: "No se pudo iniciar sesión anónimamente.", variant: 'destructive' });
          setIsLoading(false);
        });
      }
    });
    return () => unsubscribe();
  }, [fetchRecords, toast]);
  
  const resetForm = useCallback(() => {
    reset();
    setFotoPreview(null);
    setFotoAreaPreview(null);
    setCurrentRecordId(null);
  }, [reset]);

  const processImage = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = document.createElement('img');
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject('Could not get canvas context');
        const maxWidth = 300;
        const scaleFactor = maxWidth / img.width;
        canvas.width = maxWidth;
        canvas.height = img.height * scaleFactor;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
  
  const handleImageChange = (field: 'fotoAsociado' | 'fotoArea') => async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const base64 = await processImage(e.target.files[0]);
        if (field === 'fotoAsociado') setFotoPreview(base64);
        else setFotoAreaPreview(base64);
        setValue(field, base64);
      } catch (error) {
        toast({ title: "Error de imagen", description: "No se pudo procesar la imagen.", variant: "destructive" });
      }
    }
  };

  const survey1Watch = watch('survey1');

  const onSubmit = async (data: FormValues) => {
    if (!user || !db) {
      toast({ title: "Error", description: "No autenticado. No se puede guardar.", variant: "destructive" });
      return;
    }
    const dataToSave = { ...data, timestamp: serverTimestamp() };
    try {
      if (currentRecordId) {
        await updateDoc(doc(db, `users/${user.uid}/surveys`, currentRecordId), dataToSave);
        toast({ title: "Éxito", description: "Registro actualizado correctamente." });
      } else {
        await addDoc(collection(db, `users/${user.uid}/surveys`), dataToSave);
        toast({ title: "Éxito", description: "Registro guardado correctamente." });
      }
      resetForm();
      fetchRecords(user);
    } catch (e) {
      console.error("Error saving document: ", e);
      toast({ title: "Error", description: "No se pudo guardar el registro.", variant: "destructive" });
    }
  };
  
  const loadRecordForEditing = (record: SavedRecord) => {
    reset(record.data);
    setFotoPreview(record.data.fotoAsociado || null);
    setFotoAreaPreview(record.data.fotoArea || null);
    setCurrentRecordId(record.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast({ title: "Modo Edición", description: `Cargado registro de ${record.data.asociado}.`});
  };

  const handleDelete = async (id: string) => {
    if (!user || !db) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/surveys`, id));
      toast({ title: "Éxito", description: "Registro eliminado." });
      fetchRecords(user);
    } catch (e) {
      console.error("Error deleting document: ", e);
      toast({ title: "Error", description: "No se pudo eliminar el registro.", variant: "destructive" });
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Configuración Requerida</CardTitle>
        </CardHeader>
        <CardContent>
          <p>La configuración de Firebase no se ha proporcionado. Por favor, configure las variables de entorno para conectar la aplicación a Firebase.</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return <p>Cargando...</p>;
  }

  return (
    <>
      <Script src="https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js" strategy="lazyOnload" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UserIcon/> Información del Asociado</CardTitle>
            <CardDescription>Detalles generales del empleado y su entorno laboral.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="space-y-2">
                <Label htmlFor="fotoAsociado">Foto del Asociado</Label>
                <Input id="fotoAsociado" type="file" accept="image/*" onChange={handleImageChange('fotoAsociado')} className="file:text-primary file:font-semibold" />
                {fotoPreview && <Image src={fotoPreview} alt="Preview" width={100} height={100} className="rounded-full object-cover mt-2" />}
              </div>
              <div className="space-y-2">
                <Label htmlFor="fotoArea">Foto del Área de Trabajo</Label>
                <Input id="fotoArea" type="file" accept="image/*" onChange={handleImageChange('fotoArea')} className="file:text-primary file:font-semibold" />
                {fotoAreaPreview && <Image src={fotoAreaPreview} alt="Area Preview" width={100} height={100} className="rounded-lg object-cover mt-2" />}
              </div>
            </div>

            {[
              { name: 'empresa', label: 'Empresa', icon: <Building className="w-4 h-4" /> },
              { name: 'asociado', label: 'Asociado', icon: <UserIcon className="w-4 h-4" /> },
              { name: 'edad', label: 'Edad', type: 'number' },
              { name: 'puesto', label: 'Puesto de trabajo', icon: <Briefcase className="w-4 h-4" /> },
              { name: 'peso', label: 'Peso (kg)', type: 'number', step: '0.1' },
              { name: 'talla', label: 'Talla (m)', type: 'number', step: '0.01' },
              { name: 'tiempoPuesto', label: 'Tiempo en puesto (años)', type: 'number' },
              { name: 'tiempoEmpresa', label: 'Tiempo en empresa (años)', type: 'number' },
              { name: 'area', label: 'Área de trabajo', icon: <AreaChart className="w-4 h-4" /> },
            ].map(f => (
              <div key={f.name} className="space-y-2">
                <Label htmlFor={f.name} className="flex items-center gap-2">{f.icon}{f.label}</Label>
                <Controller name={f.name as keyof FormValues} control={control} render={({ field }) => (
                  <Input id={f.name} type={f.type || 'text'} {...(f.step && { step: f.step })} {...field} onChange={e => field.onChange(f.type === 'number' ? e.target.valueAsNumber || 0 : e.target.value)} />
                )} />
                {errors[f.name as keyof FormValues] && <p className="text-sm text-destructive">{errors[f.name as keyof FormValues]?.message}</p>}
              </div>
            ))}
            <div className="space-y-2">
              <Label htmlFor="genero">Género</Label>
              <Controller name="genero" control={control} render={({ field }) => (
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Masculino">Masculino</SelectItem>
                    <SelectItem value="Femenino">Femenino</SelectItem>
                    <SelectItem value="Otro">Otro</SelectItem>
                  </SelectContent>
                </Select>
              )} />
              {errors.genero && <p className="text-sm text-destructive">{errors.genero.message}</p>}
            </div>

            <div className="space-y-2 lg:col-span-3">
              <Label>Tipo de carga física manual</Label>
              <Controller name="tipoCargaFisica" control={control} render={({ field }) => <TagInput {...field} placeholder="Añadir carga..." datalistId="cargas-sug" suggestions={['Empujar', 'Jalar', 'Levantar objetos', 'Estibar']} />} />
            </div>
            <div className="space-y-2 lg:col-span-3">
              <Label>Tipo de riesgo aparente</Label>
              <Controller name="tipoRiesgo" control={control} render={({ field }) => <TagInput {...field} placeholder="Añadir riesgo..." datalistId="riesgos-sug" suggestions={['Ruido', 'Iluminación', 'Ventilación', 'Temperaturas extremas', 'Vibraciones']} />} />
            </div>
            <div className="space-y-2 lg:col-span-3">
              <Label>Enfermedades y Riesgos Ergonómicos</Label>
              <Controller name="enfermedades" control={control} render={({ field }) => <TagInput {...field} placeholder="Añadir enfermedad..." datalistId="enfermedades-sug" suggestions={['Síndrome del túnel carpiano', 'Tendinitis', 'Lumbalgia', 'Cervicalgia']} />} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><HeartPulse/> Encuesta 1: Molestias Músculo-Esqueléticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Zona Corporal</TableHead>
                    {['A: Dolor?', 'B: Persiste?', 'C: Impide labor?', 'D: Médico?', 'E: Días perdidos?'].map(h => <TableHead key={h}>{h}</TableHead>)}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {zonasCorporales.map((zona, index) => (
                    <TableRow key={zona}>
                      <TableCell className="font-medium">{zona}</TableCell>
                      {['qA', 'qB', 'qC', 'qD', 'qE'].map((q) => (
                        <TableCell key={q}>
                          <Controller name={`survey1.${index}.${q}` as const} control={control} render={({ field }) => (
                            <RadioGroup onValueChange={field.onChange} value={field.value} className="flex gap-2" disabled={q !== 'qA' && survey1Watch[index]?.qA === 'no'}>
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="si" id={`s1-${index}-${q}-si`} />
                                <Label htmlFor={`s1-${index}-${q}-si`}>Sí</Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="no" id={`s1-${index}-${q}-no`} />
                                <Label htmlFor={`s1-${index}-${q}-no`}>No</Label>
                              </div>
                            </RadioGroup>
                          )} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><HeartPulse/> Encuesta 2: Riesgo por Bipedestación</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {encuesta2Questions.map(q => (
              <div key={q.name} className="space-y-3">
                <Label className="font-semibold">{q.title}</Label>
                <Controller name={`survey2.${q.name}` as const} control={control} render={({ field }) => (
                  <RadioGroup onValueChange={field.onChange} value={field.value} className="space-y-2">
                    {q.options.map(opt => (
                      <div key={opt.value} className="flex items-center space-x-2">
                        <RadioGroupItem value={opt.value} id={`s2-${q.name}-${opt.value}`} />
                        <Label htmlFor={`s2-${q.name}-${opt.value}`}>{opt.label}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                )} />
                {errors.survey2?.[q.name] && <p className="text-sm text-destructive">{errors.survey2[q.name]?.message}</p>}
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-center gap-4">
          <Button type="submit" size="lg">
            {currentRecordId ? <><Save className="mr-2"/> Guardar Cambios</> : <><Save className="mr-2"/> Guardar Registro</>}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={resetForm}>Cancelar</Button>
        </div>
      </form>

      <Card className="mt-12">
        <CardHeader>
          <CardTitle>Registros Guardados</CardTitle>
          {savedRecords.length > 0 && (
            <CardDescription>
              Hay {savedRecords.length} registros. Puede editarlos, eliminarlos o exportar todos a Excel.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {savedRecords.length > 0 ? (
            <div className="space-y-4">
              {savedRecords.map(record => (
                <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div>
                    <p className="font-semibold">{record.data.asociado}</p>
                    <p className="text-sm text-muted-foreground">{record.data.puesto} en {record.data.empresa}</p>
                    <p className="text-xs text-muted-foreground">
                      Registrado: {record.data.timestamp?.toDate().toLocaleString() || 'N/A'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => loadRecordForEditing(record)}><Edit className="w-4 h-4" /></Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="w-4 h-4" /></Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta acción no se puede deshacer. Se eliminará permanentemente el registro de {record.data.asociado}.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(record.id)} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No hay registros guardados.</p>
          )}
        </CardContent>
        {savedRecords.length > 0 && (
          <CardFooter>
            <Button variant="secondary" disabled>
                <FileDown className="mr-2"/> Exportar a Excel (Próximamente)
            </Button>
          </CardFooter>
        )}
      </Card>
    </>
  );
}

    