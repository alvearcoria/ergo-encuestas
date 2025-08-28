
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { firebaseManager, formSchema, FormValues, AppUser, Company } from '@/lib/firebase-manager';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { User, Briefcase, AreaChart, HeartPulse, PlusCircle, X, Camera, Save, Building, Weight, Ruler, ChevronsUpDown } from 'lucide-react';
import Image from 'next/image';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';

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

  const handleAdd = (val: string) => {
    const valueToAdd = val.trim();
    if (valueToAdd && !value.includes(valueToAdd)) {
      onChange([...value, valueToAdd]);
    }
    setInputValue('');
  };
  
  const handleRemove = (tag: string) => onChange(value.filter(t => t !== tag));

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    if (suggestions.includes(newValue)) {
      handleAdd(newValue);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder={placeholder}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(inputValue); } }}
          list={datalistId}
        />
        <datalist id={datalistId}>
          {suggestions.map(s => <option key={s} value={s} />)}
        </datalist>
        <Button type="button" onClick={() => handleAdd(inputValue)} variant="outline" size="icon"><PlusCircle className="w-4 h-4" /></Button>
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


const getInitialFormValues = (companyId: string = '', companyName: string = ''): FormValues => ({
  companyId,
  empresa: companyName,
  asociado: '', genero: '', puesto: '', area: '',
  edad: 18, peso: 70, talla: 1.7, tiempoPuesto: 1, tiempoEmpresa: 1,
  tipoCargaFisica: [], tipoRiesgo: [], enfermedades: [],
  survey1: zonasCorporales.map(() => ({ qA: 'no', qB: 'no', qC: 'no', qD: 'no', qE: 'no' })),
  survey2: { bipedestacion: '', postura: '', superficie: '', calzado: '', espacio: '', malestares: '', pausas: '' },
});

export function HealthSurveyForm({ user, recordToEdit }: { user: AppUser, recordToEdit?: FormValues | null }) {
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoAreaPreview, setFotoAreaPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  
  const router = useRouter();
  const { toast } = useToast();

  const isEditing = !!recordToEdit;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: recordToEdit || getInitialFormValues(),
  });
  const { control, handleSubmit, reset, watch, setValue, formState: { errors } } = form;
  
  useEffect(() => {
    // Admins see all companies, others see only their assigned ones.
    const unsubscribe = firebaseManager.onCompanies(setCompanies, user);
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (isEditing && recordToEdit && companies.length > 0) {
      reset(recordToEdit);
      const companyToSet = companies.find(c => c.id === recordToEdit.companyId) || null;
      setSelectedCompany(companyToSet);
      if (recordToEdit.fotoAsociado) setFotoPreview(recordToEdit.fotoAsociado);
      if (recordToEdit.fotoArea) setFotoAreaPreview(recordToEdit.fotoArea);
    } else if (!isEditing && user.companyIds?.length === 1 && companies.length > 0) {
      // If user has only one company, select it by default
      const userCompany = companies.find(c => c.id === user.companyIds[0]);
      if (userCompany) {
        handleCompanyChange(userCompany.id);
      }
    }
  }, [user, companies, recordToEdit, isEditing, reset]);


  const handleCompanyChange = (companyId: string) => {
    if (isEditing && recordToEdit && companyId !== recordToEdit.companyId) {
        return;
    }
    const company = companies.find(c => c.id === companyId);
    setSelectedCompany(company || null);

    if(company) {
        if (!isEditing) {
             reset(getInitialFormValues(companyId, company?.name || ''));
        } else {
            setValue('companyId', companyId);
            setValue('empresa', company.name);
        }
        setValue('area', ''); // Reset area selection
    }
  };

  const resetForm = useCallback(() => {
    const company = companies.find(c => c.id === selectedCompany?.id);
    reset(getInitialFormValues(selectedCompany?.id, company?.name));
    setSelectedCompany(company || null);
    setFotoPreview(null);
    setFotoAreaPreview(null);
    if(isEditing) router.push('/dashboard/records');
  }, [reset, selectedCompany, companies, isEditing, router]);
  
  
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
    setIsSubmitting(true);
    try {
        await firebaseManager.saveSurvey(data, isEditing);
        toast({ title: isEditing ? "Registro Actualizado" : "Registro Guardado" });
        router.push('/dashboard/records');
    } catch (error: any) {
        console.error(error);
        toast({ title: "Error al guardar", description: error.message || 'Ocurrió un error desconocido', variant: "destructive" });
    }
    setIsSubmitting(false);
  };
  
  return (
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UserIcon/> {isEditing ? "Editando Registro" : "Información del Asociado"}</CardTitle>
            <CardDescription>
                { isEditing ? `Modificando el registro de ${recordToEdit?.asociado}` : 'Rellena los datos para crear un nuevo registro de salud.'}
                {isEditing && <Badge variant="destructive" className="ml-2">Editando</Badge>}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="empresa-select" className="flex items-center gap-2"><Building className="w-4 h-4" />Empresa</Label>
                    <Select onValueChange={handleCompanyChange} value={selectedCompany?.id || ''} disabled={isEditing}>
                        <SelectTrigger id="empresa-select"><SelectValue placeholder="Seleccionar empresa..." /></SelectTrigger>
                        <SelectContent>
                        {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    {errors.companyId && <p className="text-sm text-destructive">{errors.companyId.message}</p>}
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="area" className="flex items-center gap-2"><AreaChart className="w-4 h-4" />Área de trabajo</Label>
                    <Controller name="area" control={control} render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value} disabled={!selectedCompany}>
                        <SelectTrigger id="area-select"><SelectValue placeholder={selectedCompany ? "Seleccionar área..." : "Seleccione una empresa primero"} /></SelectTrigger>
                        <SelectContent>
                          {selectedCompany?.areas?.map(area => <SelectItem key={area} value={area}>{area}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    )} />
                  {errors.area && <p className="text-sm text-destructive">{errors.area.message}</p>}
                </div>
              </div>
            
            <div className="space-y-2">
              <Label htmlFor="asociado" className="flex items-center gap-2"><User className="w-4 h-4" />Asociado</Label>
              <Input id="asociado" {...form.register('asociado')} />
              {errors.asociado && <p className="text-sm text-destructive">{errors.asociado.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="puesto" className="flex items-center gap-2"><Briefcase className="w-4 h-4" />Puesto de trabajo</Label>
              <Input id="puesto" {...form.register('puesto')} />
              {errors.puesto && <p className="text-sm text-destructive">{errors.puesto.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="genero" className="flex items-center gap-2"><ChevronsUpDown className="w-4 h-4" />Género</Label>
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
            
             <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2 col-span-1">
                    <Label htmlFor="edad">Edad</Label>
                    <Input id="edad" type="number" inputMode="numeric" {...form.register('edad')} />
                    {errors.edad && <p className="text-sm text-destructive">{errors.edad.message}</p>}
                </div>
                <div className="space-y-2 col-span-1">
                    <Label htmlFor="peso" className="flex items-center gap-2"><Weight className="w-4 h-4" />Peso (kg)</Label>
                    <Input id="peso" type="number" inputMode="decimal" step="0.1" {...form.register('peso')} />
                    {errors.peso && <p className="text-sm text-destructive">{errors.peso.message}</p>}
                </div>
                <div className="space-y-2 col-span-1">
                    <Label htmlFor="talla" className="flex items-center gap-2"><Ruler className="w-4 h-4" />Talla (m)</Label>
                    <Input id="talla" type="number" inputMode="decimal" step="0.01" {...form.register('talla')} />
                    {errors.talla && <p className="text-sm text-destructive">{errors.talla.message}</p>}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="tiempoPuesto">Tiempo en puesto (años)</Label>
                    <Input id="tiempoPuesto" type="number" inputMode="numeric" {...form.register('tiempoPuesto')} />
                    {errors.tiempoPuesto && <p className="text-sm text-destructive">{errors.tiempoPuesto.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="tiempoEmpresa">Tiempo en empresa (años)</Label>
                    <Input id="tiempoEmpresa" type="number" inputMode="numeric" {...form.register('tiempoEmpresa')} />
                    {errors.tiempoEmpresa && <p className="text-sm text-destructive">{errors.tiempoEmpresa.message}</p>}
                </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fotoAsociado">Foto del Asociado</Label>
              <Input id="fotoAsociado" type="file" accept="image/*" onChange={handleImageChange('fotoAsociado')} className="file:text-primary file:font-semibold" />
              {fotoPreview && <Image src={fotoPreview} alt="Preview" width={100} height={100} className="rounded-full object-cover mt-2 w-24 h-24" />}
            </div>

            <div className="space-y-2 lg:col-span-3">
              <Label>Tipo de carga física manual (ej: Empujar, Jalar, Levantar objetos)</Label>
              <Controller name="tipoCargaFisica" control={control} render={({ field }) => <TagInput {...field} placeholder="Añadir carga..." datalistId="cargas-sug" suggestions={['Empujar', 'Jalar', 'Levantar objetos', 'Estibar']} />} />
            </div>
            <div className="space-y-2 lg:col-span-3">
              <Label>Tipo de riesgo aparente (ej: Ruido, Iluminación, Vibraciones)</Label>
              <Controller name="tipoRiesgo" control={control} render={({ field }) => <TagInput {...field} placeholder="Añadir riesgo..." datalistId="riesgos-sug" suggestions={['Ruido', 'Iluminación', 'Ventilación', 'Temperaturas extremas', 'Vibraciones']} />} />
            </div>
            <div className="space-y-2 lg:col-span-3">
              <Label>Enfermedades y Riesgos Ergonómicos (ej: Lumbalgia, Tendinitis)</Label>
              <Controller name="enfermedades" control={control} render={({ field }) => <TagInput {...field} placeholder="Añadir enfermedad..." datalistId="enfermedades-sug" suggestions={['Síndrome del túnel carpiano', 'Tendinitis', 'Lumbalgia', 'Cervicalgia']} />} />
            </div>
             <div className="space-y-2 lg:col-span-3">
              <Label htmlFor="fotoArea" className="flex items-center gap-2"><Camera />Evidencias Fotográficas del Área</Label>
              <Input id="fotoArea" type="file" accept="image/*" onChange={handleImageChange('fotoArea')} className="file:text-primary file:font-semibold" />
              {fotoAreaPreview && <Image src={fotoAreaPreview} alt="Area Preview" width={200} height={125} className="rounded-lg object-cover mt-2" />}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><HeartPulse/> Encuesta 1: Molestias Músculo-Esqueléticas</CardTitle>
            <CardDescription>Indicar si el asociado presenta o ha presentado dolor en las siguientes zonas corporales en el último año.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Zona Corporal</TableHead>
                    <TableHead>A: ¿Ha tenido dolor?</TableHead>
                    <TableHead>B: ¿El dolor persiste?</TableHead>
                    <TableHead>C: ¿Le impide su labor?</TableHead>
                    <TableHead>D: ¿Acudió al médico?</TableHead>
                    <TableHead>E: ¿Ha perdido días?</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {zonasCorporales.map((zona, index) => (
                    <TableRow key={zona} className={survey1Watch[index]?.qA === 'si' ? 'bg-muted/50' : ''}>
                      <TableCell className="font-medium">{zona}</TableCell>
                      {(['qA', 'qB', 'qC', 'qD', 'qE'] as const).map((q) => (
                        <TableCell key={q}>
                          <Controller name={`survey1.${index}.${q}`} control={control} render={({ field }) => (
                            <RadioGroup onValueChange={field.onChange} value={field.value} className="flex gap-4" disabled={q !== 'qA' && survey1Watch[index]?.qA === 'no'}>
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
            <CardDescription>Evaluar los factores de riesgo asociados a la postura de pie prolongada.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {encuesta2Questions.map(q => (
              <div key={q.name} className="space-y-3">
                <Label className="font-semibold">{q.title}</Label>
                <Controller name={`survey2.${q.name}`} control={control} render={({ field }) => (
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

        <div className="flex justify-center gap-4 pb-8">
          <Button type="submit" size="lg" disabled={isSubmitting || !selectedCompany}>
             <Save className="mr-2"/> {isEditing ? 'Actualizar Registro' : 'Guardar Registro'}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={resetForm}>
             {isEditing ? 'Cancelar Edición' : 'Limpiar Formulario'}
          </Button>
        </div>
      </form>
  );
}

    