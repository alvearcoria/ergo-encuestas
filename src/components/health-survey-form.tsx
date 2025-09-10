

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { firebaseManager, AppUser, Company, formSchema, FormValues } from '@/lib/firebase-manager';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TagInput } from '@/components/ui/tag-input';
import { User, Activity, HeartPulse, Save } from 'lucide-react';
import { Badge } from './ui/badge';

const zonasCorporales = [
  "Cuello", "Espalda dorsal", "Espalda lumbar", "Hombros y brazos",
  "Codos y antebrazos", "Muñecas y manos", "Caderas, nalgas, muslos",
  "Rodillas y piernas", "Tobillos y pies"
];
const preguntasPorZona = [
    { key: "qA", text: "¿Ha tenido dolor en el último año?" },
    { key: "qB", text: "¿El dolor persiste?" },
    { key: "qC", text: "¿Le impide su labor?" },
    { key: "qD", text: "¿Acudió al médico por este dolor?" },
    { key: "qE", text: "¿Ha perdido días de trabajo por este dolor?" }
];

const encuesta2Options = [
    { name: "bipedestacion", label: "Tiempo de pie", options: [{value: "1", label: "≤ 30 min"}, {value: "2", label:"> 30 min y ≤ 1 hora"}, {value: "3", label: "> 1 hora"}] },
    { name: "postura", label: "Posibilidad de cambiar postura", options: [{value: "1", label: "Frecuente"}, {value: "2", label: "Algunas veces"}, {value: "3", label: "No puede"}] },
    { name: "superficie", label: "Superficie de trabajo", options: [{value: "1", label: "Blanda"}, {value: "2", label: "Firme"}, {value: "3", label: "Dura"}] },
    { name: "calzado", label: "Calzado utilizado", options: [{value: "1", label: "Ergonómico"}, {value: "2", label: "Aceptable"}, {value: "3", label: "Inadecuado"}] },
    { name: "espacio", label: "Espacio para moverse", options: [{value: "1", label: "Amplio"}, {value: "2", label: "Limitado"}, {value: "3", label: "Muy reducido"}] },
    { name: "malestares", label: "Malestares reportados", options: [{value: "1", label: "Ninguno"}, {value: "2", "label": "Ocasional"}, {value: "3", "label": "Frecuente"}] },
    { name: "pausas", label: "Pausas", options: [{value: "1", label: "Planeadas"}, {value: "2", label: "No programadas"}, {value: "3", "label": "No tiene"}] }
] as const;

const timeUnits = [
    { value: 'dias', label: 'Días' },
    { value: 'meses', label: 'Meses' },
    { value: 'años', label: 'Años' },
];

interface HealthSurveyFormProps {
    user: AppUser;
    isEditing?: boolean;
    recordToEdit?: FormValues | null;
}

const getDefaultValues = (user: AppUser, recordToEdit: FormValues | null = null): z.infer<typeof formSchema> => {
    if (recordToEdit) {
        // Ensure data from DB fits the form structure, especially nested objects
        const defaults = {
            ...formSchema.shape,
            ...recordToEdit,
            companyId: recordToEdit.companyId || '',
            subject: {
                ...formSchema.shape.subject.shape,
                ...recordToEdit.subject,
                tiempoPuesto: {
                    valor: recordToEdit.subject.tiempoPuesto?.valor ?? 0,
                    unidad: recordToEdit.subject.tiempoPuesto?.unidad ?? 'años',
                },
                tiempoEmpresa: {
                    valor: recordToEdit.subject.tiempoEmpresa?.valor ?? 0,
                    unidad: recordToEdit.subject.tiempoEmpresa?.unidad ?? 'años',
                }
            },
            risks: {
                ...formSchema.shape.risks.shape,
                ...recordToEdit.risks
            },
            survey1_msk: {
                ...recordToEdit.survey1_msk
            },
            survey2_biped: {
                ...recordToEdit.survey2_biped
            }
        };
        // @ts-ignore
        return defaults;
    }
    return {
        state: 'active',
        companyId: undefined,
        context: {
            companyName: '',
            area: ''
        },
        subject: { 
            asociado: '', 
            puesto: '', 
            genero: '',
            // @ts-ignore
            edad: '', 
            peso: 0, 
            talla: 0, 
            // @ts-ignore
            tiempoPuesto: { valor: '', unidad: 'años' }, 
            // @ts-ignore
            tiempoEmpresa: { valor: '', unidad: 'años' }, 
        },
        survey1_msk: {
            zonas: Array(9).fill({ qA: 'no', qB: 'no', qC: 'no', qD: 'no', qE: 'no' })
        },
        survey2_biped: {
            bipedestacion: '', postura: '', superficie: '', calzado: '', espacio: '', malestares: '', pausas: ''
        },
        risks: {
            tipoCargaFisica: [],
            tipoRiesgo: [], 
            enfermedades: []
        },
        media: { fotoAsociado: '', fotoArea: '' },
        audit: {
            createdBy: { uid: user.uid, email: user.email! },
            createdAt: new Date(),
        }
    };
};


export function HealthSurveyForm({ user, isEditing = false, recordToEdit = null }: HealthSurveyFormProps) {
    const [companies, setCompanies] = useState<Company[]>([]);
    const [selectedCompanyAreas, setSelectedCompanyAreas] = useState<string[]>([]);
    const router = useRouter();
    const { toast } = useToast();
    const formRef = useRef<HTMLFormElement>(null);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: getDefaultValues(user, recordToEdit),
    });

    const selectedCompanyId = useWatch({ control: form.control, name: 'companyId' });

    useEffect(() => {
        const unsubscribe = firebaseManager.onCompanies(setCompanies, user);
        return () => unsubscribe();
    }, [user]);

    useEffect(() => {
        if (selectedCompanyId) {
            const company = companies.find(c => c.id === selectedCompanyId);
            setSelectedCompanyAreas(company?.areas || []);
            // No resetees el valor del área si estamos editando y el área ya es válida
            const currentArea = form.getValues('context.area');
            if (company && !company.areas.includes(currentArea)) {
                 form.setValue('context.area', '');
            }
        } else {
            setSelectedCompanyAreas([]);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCompanyId, companies]);
    
    const onSubmit = async (data: z.infer<typeof formSchema>) => {
        try {
            const companyName = companies.find(c => c.id === data.companyId)?.name;
            if (!companyName) {
                toast({ title: "Error de validación", description: "No se encontró el nombre de la empresa.", variant: "destructive" });
                return;
            }

            const payload = { ...data, context: { ...data.context, companyName } };

            await firebaseManager.saveSurvey(payload, isEditing);
            toast({ title: isEditing ? "Registro Actualizado" : "Registro Guardado", description: "La encuesta se ha guardado correctamente." });

            if(isEditing){
                router.push('/dashboard/records');
            } else {
                const currentCompanyId = form.getValues('companyId');
                form.reset(getDefaultValues(user));
                form.setValue('companyId', currentCompanyId);
                formRef.current?.scrollIntoView({ behavior: 'smooth' });
            }
        } catch (error: any) {
             toast({ title: "Error al guardar", description: error.message || "Ocurrió un error inesperado.", variant: "destructive" });
             console.error("Save survey error:", error);
        }
    };

    return (
        <form ref={formRef} onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-8">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><User/> {isEditing ? "Editando Registro" : "Información del Asociado"}</CardTitle>
                    <CardDescription>
                        { isEditing ? `Modificando el registro de ${recordToEdit?.subject?.asociado}` : 'Rellena los datos para crear un nuevo registro de salud.'}
                        {isEditing && <Badge variant="destructive" className="ml-2">Editando</Badge>}
                        <p className="text-xs text-muted-foreground mt-2">Los campos con * son obligatorios.</p>
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="grid gap-2">
                        <Label htmlFor="empresa">Empresa *</Label>
                        <Controller
                            name="companyId"
                            control={form.control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger id="empresa"><SelectValue placeholder="Seleccionar empresa..." /></SelectTrigger>
                                    <SelectContent>
                                        {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                         {form.formState.errors.companyId && <p className="text-sm text-destructive">{form.formState.errors.companyId.message}</p>}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="area">Área de trabajo *</Label>
                         <Controller
                            name="context.area"
                            control={form.control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value} disabled={!selectedCompanyId}>
                                    <SelectTrigger id="area"><SelectValue placeholder="Seleccionar área..." /></SelectTrigger>
                                    <SelectContent>
                                        {selectedCompanyAreas.length > 0 ? (
                                            selectedCompanyAreas.map((area, index) => <SelectItem key={`${area}-${index}`} value={area}>{area}</SelectItem>)
                                        ) : (
                                            <SelectItem value="no-areas-placeholder" disabled>Seleccione una empresa primero</SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                         {form.formState.errors.context?.area && <p className="text-sm text-destructive">{form.formState.errors.context.area.message}</p>}
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="asociado">Nombre del Asociado *</Label>
                        <Input id="asociado" placeholder="Juan Pérez" {...form.register('subject.asociado')} />
                         {form.formState.errors.subject?.asociado && <p className="text-sm text-destructive">{form.formState.errors.subject.asociado.message}</p>}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="puesto">Puesto de trabajo *</Label>
                        <Input id="puesto" placeholder="Operador de producción" {...form.register('subject.puesto')} />
                         {form.formState.errors.subject?.puesto && <p className="text-sm text-destructive">{form.formState.errors.subject.puesto.message}</p>}
                    </div>
                    <div className="grid gap-2">
                        <Label>Género *</Label>
                        <Controller
                            name="subject.genero"
                            control={form.control}
                            render={({ field }) => (
                                <RadioGroup onValueChange={field.onChange} value={field.value} className="flex items-center gap-4">
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="masculino" id="masculino" /><Label htmlFor="masculino">Masculino</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="femenino" id="femenino" /><Label htmlFor="femenino">Femenino</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="otro" id="otro" /><Label htmlFor="otro">Otro</Label></div>
                                </RadioGroup>
                            )}
                        />
                        {form.formState.errors.subject?.genero && <p className="text-sm text-destructive">{form.formState.errors.subject.genero.message}</p>}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="edad">Edad *</Label>
                        <Input id="edad" type="number" placeholder="35" {...form.register('subject.edad')} />
                         {form.formState.errors.subject?.edad && <p className="text-sm text-destructive">{form.formState.errors.subject.edad.message}</p>}
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="peso">Peso (kg)</Label>
                        <Input id="peso" type="number" placeholder="70.5" step="0.1" {...form.register('subject.peso')} />
                         {form.formState.errors.subject?.peso && <p className="text-sm text-destructive">{form.formState.errors.subject.peso.message}</p>}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="talla">Talla (m)</Label>
                        <Input id="talla" type="number" placeholder="1.75" step="0.01" {...form.register('subject.talla')} />
                         {form.formState.errors.subject?.talla && <p className="text-sm text-destructive">{form.formState.errors.subject.talla.message}</p>}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="tiempoPuesto">Tiempo en puesto *</Label>
                        <div className="flex gap-2">
                            <Input id="tiempoPuesto" type="number" placeholder="2" {...form.register('subject.tiempoPuesto.valor')} className="w-2/3"/>
                            <Controller
                                name="subject.tiempoPuesto.unidad"
                                control={form.control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} defaultValue={isEditing ? recordToEdit?.subject.tiempoPuesto.unidad : 'años'}>
                                        <SelectTrigger className="w-1/3"><SelectValue placeholder="..."/></SelectTrigger>
                                        <SelectContent>
                                            {timeUnits.map(unit => <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                         {form.formState.errors.subject?.tiempoPuesto?.valor && <p className="text-sm text-destructive">{form.formState.errors.subject.tiempoPuesto.valor.message}</p>}
                         {form.formState.errors.subject?.tiempoPuesto?.unidad && <p className="text-sm text-destructive">{form.formState.errors.subject.tiempoPuesto.unidad.message}</p>}
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="tiempoEmpresa">Tiempo en empresa *</Label>
                         <div className="flex gap-2">
                            <Input id="tiempoEmpresa" type="number" placeholder="5" {...form.register('subject.tiempoEmpresa.valor')} className="w-2/3" />
                             <Controller
                                name="subject.tiempoEmpresa.unidad"
                                control={form.control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} defaultValue={isEditing ? recordToEdit?.subject.tiempoEmpresa.unidad : 'años'}>
                                        <SelectTrigger className="w-1/3"><SelectValue placeholder="..."/></SelectTrigger>
                                        <SelectContent>
                                            {timeUnits.map(unit => <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                        {form.formState.errors.subject?.tiempoEmpresa?.valor && <p className="text-sm text-destructive">{form.formState.errors.subject.tiempoEmpresa.valor.message}</p>}
                        {form.formState.errors.subject?.tiempoEmpresa?.unidad && <p className="text-sm text-destructive">{form.formState.errors.subject.tiempoEmpresa.unidad.message}</p>}
                    </div>
                     <div className="grid gap-2 md:col-span-2 lg:col-span-3">
                        <Label>Tipo de actividad física en el puesto *</Label>
                        <Controller
                            name="risks.tipoCargaFisica"
                            control={form.control}
                            render={({ field }) => (
                                <TagInput
                                    tags={field.value}
                                    onTagsChange={field.onChange}
                                    placeholder="Añadir actividad y presionar Enter..."
                                    suggestions={["Empujar", "Jalar", "Levantar objetos", "Estibar"]}
                                />
                            )}
                        />
                        {form.formState.errors.risks?.tipoCargaFisica && <p className="text-sm text-destructive">{form.formState.errors.risks.tipoCargaFisica.message}</p>}
                         <p className="text-xs text-muted-foreground">Ej: Empujar, Jalar, Levantar objetos.</p>
                    </div>
                    <div className="grid gap-2 md:col-span-2 lg:col-span-3">
                        <Label>Tipo de riesgo aparente (Opcional)</Label>
                        <Controller
                            name="risks.tipoRiesgo"
                            control={form.control}
                            render={({ field }) => (
                                <TagInput
                                    tags={field.value}
                                    onTagsChange={field.onChange}
                                    placeholder="Añadir riesgo y presionar Enter..."
                                    suggestions={["Ruido", "Iluminación", "Ventilación", "Temperaturas extremas", "Vibraciones"]}
                                />
                            )}
                        />
                         <p className="text-xs text-muted-foreground">Ej: Ruido, Iluminación, Vibraciones.</p>
                    </div>
                    <div className="grid gap-2 md:col-span-2 lg:col-span-3">
                        <Label>Enfermedades y Riesgos Ergonómicos (Opcional)</Label>
                        <Controller
                            name="risks.enfermedades"
                            control={form.control}
                            render={({ field }) => (
                                <TagInput
                                    tags={field.value}
                                    onTagsChange={field.onChange}
                                    placeholder="Añadir enfermedad y presionar Enter..."
                                    suggestions={["Síndrome del túnel carpiano", "Tendinitis", "Lumbalgia", "Cervicalgia"]}
                                />
                            )}
                        />
                        <p className="text-xs text-muted-foreground">Ej: Lumbalgia, Tendinitis.</p>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><HeartPulse /> Encuesta 1: Molestias Músculo-Esqueléticas</CardTitle>
                    <CardDescription>Marque "Sí" o "No" para cada pregunta en las diferentes zonas corporales. (Opcional)</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="min-w-[200px]">Zona Corporal</TableHead>
                                    {preguntasPorZona.map(q => <TableHead key={q.key} className="min-w-[150px] text-center">{q.text}</TableHead>)}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {zonasCorporales.map((zona, zonaIdx) => (
                                    <TableRow key={zona}>
                                        <TableCell className="font-medium">{zona}</TableCell>
                                        {preguntasPorZona.map((pregunta, preguntaIdx) => (
                                            <TableCell key={pregunta.key} className="text-center">
                                                <Controller
                                                    name={`survey1_msk.zonas.${zonaIdx}.${pregunta.key as 'qA'|'qB'|'qC'|'qD'|'qE'}`}
                                                    control={form.control}
                                                    render={({ field }) => (
                                                        <RadioGroup onValueChange={field.onChange} value={field.value} className="flex justify-center gap-4">
                                                            <div className="flex items-center space-x-2"><RadioGroupItem value="si" id={`${zonaIdx}-${pregunta.key}-si`} /><Label htmlFor={`${zonaIdx}-${pregunta.key}-si`}>Sí</Label></div>
                                                            <div className="flex items-center space-x-2"><RadioGroupItem value="no" id={`${zonaIdx}-${pregunta.key}-no`} /><Label htmlFor={`${zonaIdx}-${pregunta.key}-no`}>No</Label></div>
                                                        </RadioGroup>
                                                    )}
                                                />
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
                    <CardTitle className="flex items-center gap-2"><Activity/> Encuesta 2: Riesgo por Bipedestación</CardTitle>
                    <CardDescription>Seleccione la opción que mejor describa la situación del asociado. (Opcional)</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {encuesta2Options.map(q => (
                         <div key={q.name} className="grid gap-2">
                            <Label>{q.label}</Label>
                            <Controller
                                name={`survey2_biped.${q.name}`}
                                control={form.control}
                                render={({ field }) => (
                                    <RadioGroup onValueChange={field.onChange} value={field.value}>
                                        {q.options.map((opt) => (
                                             <div key={opt.value} className="flex items-center space-x-2">
                                                <RadioGroupItem value={opt.value} id={`${q.name}-${opt.value}`} />
                                                <Label htmlFor={`${q.name}-${opt.value}`}>{opt.label}</Label>
                                            </div>
                                        ))}
                                    </RadioGroup>
                                )}
                            />
                            {form.formState.errors.survey2_biped?.[q.name] && <p className="text-sm text-destructive">{form.formState.errors.survey2_biped[q.name]?.message}</p>}
                        </div>
                    ))}
                </CardContent>
            </Card>

             <div className="flex justify-center gap-4 mt-4">
                <Button size="lg" type="submit" disabled={form.formState.isSubmitting}>
                    <Save className="mr-2"/> {isEditing ? 'Guardar Cambios' : 'Guardar Registro'}
                </Button>
            </div>
        </form>
    );
}
