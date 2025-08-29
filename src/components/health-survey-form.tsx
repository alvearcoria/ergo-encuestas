
'use client';

import React from 'react';
import { AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TagInput } from '@/components/ui/tag-input';
import { User, Activity, HeartPulse, Camera, Save, Trash2 } from 'lucide-react';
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
    { name: "malestares", label: "Malestares reportados", options: [{value: "1", label: "Ninguno"}, {value: "2", label: "Ocasional"}, {value: "3", label: "Frecuente"}] },
    { name: "pausas", label: "Pausas", options: [{value: "1", label: "Planeadas"}, {value: "2", label: "No programadas"}, {value: "3", label: "No tiene"}] }
];

// Placeholder component props. The real logic will be added later.
interface HealthSurveyFormProps {
    user: AppUser;
    isEditing?: boolean;
    recordToEdit?: any; // Replace 'any' with the actual record type later
}

export function HealthSurveyForm({ user, isEditing = false, recordToEdit = null }: HealthSurveyFormProps) {

    return (
        <form className="flex flex-col gap-8">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><User/> {isEditing ? "Editando Registro" : "Información del Asociado"}</CardTitle>
                    <CardDescription>
                        { isEditing ? `Modificando el registro de ${recordToEdit?.subject?.asociado}` : 'Rellena los datos para crear un nuevo registro de salud.'}
                        {isEditing && <Badge variant="destructive" className="ml-2">Editando</Badge>}
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Context Fields */}
                    <div className="grid gap-2">
                        <Label htmlFor="empresa">Empresa</Label>
                        <Select>
                            <SelectTrigger id="empresa"><SelectValue placeholder="Seleccionar empresa..." /></SelectTrigger>
                            <SelectContent><SelectItem value="placeholder">Cargando...</SelectItem></SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="area">Área de trabajo</Label>
                        <Select>
                            <SelectTrigger id="area"><SelectValue placeholder="Seleccionar área..." /></SelectTrigger>
                            <SelectContent><SelectItem value="placeholder">Seleccione una empresa primero</SelectItem></SelectContent>
                        </Select>
                    </div>
                    {/* Subject Fields */}
                    <div className="grid gap-2">
                        <Label htmlFor="asociado">Nombre del Asociado</Label>
                        <Input id="asociado" placeholder="Juan Pérez" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="puesto">Puesto de trabajo</Label>
                        <Input id="puesto" placeholder="Operador de producción" />
                    </div>
                    <div className="grid gap-2">
                        <Label>Género</Label>
                        <RadioGroup className="flex items-center gap-4">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="masculino" id="masculino" /><Label htmlFor="masculino">Masculino</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="femenino" id="femenino" /><Label htmlFor="femenino">Femenino</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="otro" id="otro" /><Label htmlFor="otro">Otro</Label></div>
                        </RadioGroup>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="edad">Edad</Label>
                        <Input id="edad" type="number" placeholder="35" inputMode="numeric"/>
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="peso">Peso (kg)</Label>
                        <Input id="peso" type="number" placeholder="70.5" inputMode="decimal"/>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="talla">Talla (m)</Label>
                        <Input id="talla" type="number" placeholder="1.75" step="0.01" inputMode="decimal"/>
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="tiempoPuesto">Tiempo en puesto (años)</Label>
                        <Input id="tiempoPuesto" type="number" placeholder="2" inputMode="numeric"/>
                    </div>
                     <div className="grid gap-2">
                        <Label htmlFor="tiempoEmpresa">Tiempo en empresa (años)</Label>
                        <Input id="tiempoEmpresa" type="number" placeholder="5" inputMode="numeric"/>
                    </div>
                    {/* Media Fields */}
                    <div className="grid gap-2 items-start">
                        <Label htmlFor="fotoAsociado">Foto del Asociado</Label>
                        <div className="flex items-center gap-4">
                            <div className="w-24 h-24 bg-muted rounded-md flex items-center justify-center">
                                <Camera className="w-8 h-8 text-muted-foreground"/>
                            </div>
                            <Input id="fotoAsociado" type="file" className="flex-1" />
                        </div>
                    </div>
                    <div className="grid gap-2 md:col-span-2 lg:col-span-3 items-start">
                        <Label htmlFor="fotoArea">Evidencias Fotográficas del Área</Label>
                        <Input id="fotoArea" type="file" multiple />
                    </div>
                    {/* Risk Fields */}
                     <div className="grid gap-2">
                        <Label>Tipo de carga física manual</Label>
                        <TagInput placeholder="Añadir carga y presionar Enter..." suggestions={["Empujar", "Jalar", "Levantar objetos", "Estibar"]} />
                         <p className="text-xs text-muted-foreground">Ej: Empujar, Jalar, Levantar objetos.</p>
                    </div>
                    <div className="grid gap-2">
                        <Label>Tipo de riesgo aparente</Label>
                        <TagInput placeholder="Añadir riesgo y presionar Enter..." suggestions={["Ruido", "Iluminación", "Ventilación", "Temperaturas extremas", "Vibraciones"]} />
                         <p className="text-xs text-muted-foreground">Ej: Ruido, Iluminación, Vibraciones.</p>
                    </div>
                    <div className="grid gap-2">
                        <Label>Enfermedades y Riesgos Ergonómicos</Label>
                        <TagInput placeholder="Añadir enfermedad y presionar Enter..." suggestions={["Síndrome del túnel carpiano", "Tendinitis", "Lumbalgia", "Cervicalgia"]} />
                        <p className="text-xs text-muted-foreground">Ej: Lumbalgia, Tendinitis.</p>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><HeartPulse /> Encuesta 1: Molestias Músculo-Esqueléticas</CardTitle>
                    <CardDescription>Marque "Sí" o "No" para cada pregunta en las diferentes zonas corporales.</CardDescription>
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
                                        {preguntasPorZona.map((pregunta) => (
                                            <TableCell key={pregunta.key} className="text-center">
                                                <RadioGroup className="flex justify-center gap-4">
                                                    <div className="flex items-center space-x-2"><RadioGroupItem value="si" id={`${zona}-${pregunta.key}-si`} /><Label htmlFor={`${zona}-${pregunta.key}-si`}>Sí</Label></div>
                                                    <div className="flex items-center space-x-2"><RadioGroupItem value="no" id={`${zona}-${pregunta.key}-no`} /><Label htmlFor={`${zona}-${pregunta.key}-no`}>No</Label></div>
                                                </RadioGroup>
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
                    <CardDescription>Seleccione la opción que mejor describa la situación del asociado.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {encuesta2Options.map(q => (
                         <div key={q.name} className="grid gap-2">
                            <Label>{q.label}</Label>
                            <RadioGroup>
                                {q.options.map((opt) => (
                                     <div key={opt.value} className="flex items-center space-x-2">
                                        <RadioGroupItem value={opt.value} id={`${q.name}-${opt.value}`} />
                                        <Label htmlFor={`${q.name}-${opt.value}`}>{opt.label}</Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>
                    ))}
                </CardContent>
            </Card>

             <div className="flex justify-center gap-4 mt-4">
                <Button size="lg" type="submit"><Save className="mr-2"/> Guardar Registro</Button>
                <Button size="lg" type="reset" variant="outline"><Trash2 className="mr-2"/> Limpiar Formulario</Button>
            </div>
        </form>
    );
}
