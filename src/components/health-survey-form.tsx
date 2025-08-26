"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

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
import { User as UserIcon, Building, Briefcase, AreaChart, HeartPulse, Trash2, Edit, Save, FileDown, PlusCircle, X, Camera, LogOut, FileSignature } from 'lucide-react';
import Image from 'next/image';
import Script from 'next/script';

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

const LOCAL_STORAGE_KEY = 'healthSurveyData';

export function HealthSurveyForm() {
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoAreaPreview, setFotoAreaPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  useEffect(() => {
    try {
      const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        reset(parsedData);
        if (parsedData.fotoAsociado) setFotoPreview(parsedData.fotoAsociado);
        if (parsedData.fotoArea) setFotoAreaPreview(parsedData.fotoArea);
        toast({ title: "Datos recuperados", description: "Se cargó el último formulario guardado." });
      }
    } catch (error) {
      console.error("Failed to parse saved data from localStorage", error);
      toast({ title: "Error", description: "No se pudieron recuperar los datos guardados.", variant: "destructive" });
    }
  }, [reset, toast]);

  const resetForm = useCallback(() => {
    reset();
    setFotoPreview(null);
    setFotoAreaPreview(null);
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      toast({ title: "Formulario limpiado", description: "Puede empezar un nuevo registro."});
    } catch (error) {
       toast({ title: "Error", description: "No se pudo limpiar el almacenamiento local.", variant: "destructive" });
    }
  }, [reset, toast]);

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
  const allFormValues = watch();

  const handleSaveForLater = () => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(allFormValues));
      toast({ title: "Guardado", description: "El formulario se ha guardado localmente." });
    } catch (error) {
      toast({ title: "Error", description: "No se pudo guardar el formulario.", variant: "destructive" });
    }
  };
  
  const onSubmit = async (data: FormValues) => {
     // This function will be used for final submission (e.g., to an API or for export)
     // For now, it will just show a success message.
    setIsSubmitting(true);
    console.log("Form data submitted:", data);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));

    toast({ title: "Éxito", description: "El registro ha sido procesado (simulado)." });
    
    // Cleanup local storage after "final" submission
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    resetForm();
    setIsSubmitting(false);
  };
  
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
            <div className="space-y-2">
              <Label htmlFor="fotoAsociado">Foto del Asociado</Label>
              <Input id="fotoAsociado" type="file" accept="image/*" onChange={handleImageChange('fotoAsociado')} className="file:text-primary file:font-semibold" />
              {fotoPreview && <Image src={fotoPreview} alt="Preview" width={100} height={100} className="rounded-full object-cover mt-2" />}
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
                <Select onValueChange={field.onChange} value={field.value}>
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
            <div className="space-y-2 lg:col-span-3">
              <Label htmlFor="fotoArea" className="flex items-center gap-2"><Camera />Evidencias</Label>
              <Input id="fotoArea" type="file" accept="image/*" onChange={handleImageChange('fotoArea')} className="file:text-primary file:font-semibold" />
              {fotoAreaPreview && <Image src={fotoAreaPreview} alt="Area Preview" width={100} height={100} className="rounded-lg object-cover mt-2" />}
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
          <Button type="button" variant="secondary" size="lg" onClick={handleSaveForLater}>
            <FileSignature className="mr-2"/> Guardar para después
          </Button>
          <Button type="submit" size="lg" disabled={isSubmitting}>
             {isSubmitting ? "Procesando..." : <><Save className="mr-2"/> Finalizar y Exportar</>}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={resetForm}>
            <LogOut className="mr-2"/> Cancelar y Borrar
          </Button>
        </div>
      </form>

      <Card className="mt-12">
        <CardHeader>
          <CardTitle>Exportar Datos</CardTitle>
          <CardDescription>
            Cuando finalice y exporte un registro, los datos se procesarán y se eliminarán del guardado local.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <p className="text-muted-foreground">La funcionalidad de exportación a Excel estará disponible próximamente.</p>
        </CardContent>
        <CardFooter>
            <Button variant="secondary" disabled>
                <FileDown className="mr-2"/> Exportar a Excel (Próximamente)
            </Button>
          </CardFooter>
      </Card>
    </>
  );
}
