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
import { User as UserIcon, Building, Briefcase, AreaChart, HeartPulse, Trash2, Edit, Save, FileDown, PlusCircle, X, Camera } from 'lucide-react';
import Image from 'next/image';
import Script from 'next/script';

const formSchema = z.object({
  id: z.string().optional(), // Unique ID for each record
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

const LOCAL_STORAGE_KEY = 'healthSurveyRecords';
const COMPANIES_STORAGE_KEY = 'healthSurveyCompanies';

const getInitialFormValues = (): FormValues => ({
  empresa: '', asociado: '', genero: '', puesto: '', area: '',
  edad: 18, peso: 70, talla: 1.7, tiempoPuesto: 1, tiempoEmpresa: 1,
  tipoCargaFisica: [], tipoRiesgo: [], enfermedades: [],
  survey1: zonasCorporales.map(() => ({ qA: 'no', qB: 'no', qC: 'no', qD: 'no', qE: 'no' })),
  survey2: { bipedestacion: '', postura: '', superficie: '', calzado: '', espacio: '', malestares: '', pausas: '' },
});

export function HealthSurveyForm() {
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoAreaPreview, setFotoAreaPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedRecords, setSavedRecords] = useState<FormValues[]>([]);
  const [companies, setCompanies] = useState<string[]>([]);
  const [newCompany, setNewCompany] = useState('');

  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getInitialFormValues(),
  });
  const { control, handleSubmit, reset, watch, setValue, getValues } = form;

  const empresaWatch = watch('empresa');

  useEffect(() => {
    try {
      const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedData) {
        setSavedRecords(JSON.parse(savedData));
      }
      const savedCompanies = localStorage.getItem(COMPANIES_STORAGE_KEY);
      if (savedCompanies) {
        setCompanies(JSON.parse(savedCompanies));
      }
    } catch (error) {
      console.error("Failed to parse saved data from localStorage", error);
      toast({ title: "Error", description: "No se pudieron recuperar los registros guardados.", variant: "destructive" });
    }
  }, [toast]);
  
  const handleAddCompany = () => {
    const trimmedCompany = newCompany.trim();
    if (trimmedCompany && !companies.includes(trimmedCompany)) {
      const updatedCompanies = [...companies, trimmedCompany];
      setCompanies(updatedCompanies);
      localStorage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify(updatedCompanies));
      setValue('empresa', trimmedCompany); // Select the new company
      setNewCompany(''); // Reset input
      toast({ title: "Empresa Añadida", description: `Se ha añadido "${trimmedCompany}" a la lista.` });
    } else if (companies.includes(trimmedCompany)) {
      toast({ title: "Empresa ya existe", variant: "destructive" });
    }
  };

  const handleDeleteCompany = () => {
    const companyToDelete = empresaWatch;
    if (!companyToDelete) {
        toast({ title: "Seleccione una empresa", description: "Debes seleccionar una empresa para eliminarla.", variant: "destructive" });
        return;
    }
    const updatedCompanies = companies.filter(c => c !== companyToDelete);
    setCompanies(updatedCompanies);
    localStorage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify(updatedCompanies));
    setValue('empresa', ''); // Reset selection
    toast({ title: "Empresa Eliminada", description: `Se ha eliminado "${companyToDelete}" de la lista.` });
  };


  const resetForm = useCallback(() => {
    reset(getInitialFormValues());
    setFotoPreview(null);
    setFotoAreaPreview(null);
    setEditingId(null);
  }, [reset]);
  
  const handleEdit = (record: FormValues) => {
    setEditingId(record.id!);
    reset(record);
    if (record.fotoAsociado) setFotoPreview(record.fotoAsociado);
    if (record.fotoArea) setFotoAreaPreview(record.fotoArea);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast({ title: "Modo Edición", description: `Editando el registro de ${record.asociado}.` });
  };
  
  const handleDelete = (id: string) => {
      const updatedRecords = savedRecords.filter(record => record.id !== id);
      setSavedRecords(updatedRecords);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedRecords));
      toast({ title: "Registro Eliminado", description: "El registro ha sido eliminado." });
  };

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
    
    let updatedRecords;
    if (editingId) {
      // Update existing record
      updatedRecords = savedRecords.map(record => record.id === editingId ? { ...data, id: editingId } : record);
      toast({ title: "Registro Actualizado", description: `Se actualizó el registro de ${data.asociado}.` });
    } else {
      // Add new record
      const newRecord = { ...data, id: new Date().toISOString() };
      updatedRecords = [...savedRecords, newRecord];
      toast({ title: "Registro Guardado", description: `Se guardó el registro de ${data.asociado}.` });
    }
    
    setSavedRecords(updatedRecords);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedRecords));
    
    resetForm();
    setIsSubmitting(false);
  };
  
  const createAnalysisSheet = (records: FormValues[]) => {
      const analysisData: any[] = [];
      const totalRecords = records.length;
      if (totalRecords === 0) return null;

      const ageRanges = { '18-29': [18, 29], '30-39': [30, 39], '40-49': [40, 49], '50+': [50, 150] };
      const genders = [...new Set(records.map(r => r.genero))];
      const areas = [...new Set(records.map(r => r.area))];
      const physicalLoads = [...new Set(records.flatMap(r => r.tipoCargaFisica || []))];

      analysisData.push([{'Análisis General de Encuestas': 'Análisis Demográfico y de Riesgo'}]);
      analysisData.push(['', 'Total de Registros', totalRecords]);
      analysisData.push([]); 

      // Gender Analysis
      analysisData.push(['Análisis por Género' ]);
      analysisData.push(['', 'Total', '% del Total', 'Riesgo Alto', '% Riesgo Alto', 'Obesidad', '% Obesidad' ]);
      const genderData = records.reduce((acc, rec) => {
          const gender = rec.genero || 'No especificado';
          if (!acc[gender]) acc[gender] = { total: 0, highRisk: 0, obesity: 0 };
          acc[gender].total++;
          const survey1Score = rec.survey1.map(s => (s.qA === 'si' ? 2 : 0) + (s.qB === 'si' ? 1 : 0) + (s.qC === 'si' ? 3 : 0) + (s.qD === 'si' ? 2 : 0) + (s.qE === 'si' ? 2 : 0)).reduce((a, b) => a + b, 0);
          const survey2Score = Object.values(rec.survey2).reduce((a, v) => a + parseInt(v || '0'), 0);
          if (survey1Score > 10 || survey2Score > 14) acc[gender].highRisk++;
          const imc = rec.talla > 0 ? rec.peso / (rec.talla * rec.talla) : 0;
          if (imc >= 30) acc[gender].obesity++;
          return acc;
      }, {} as {[key: string]: {total: number, highRisk: number, obesity: number}});
      genders.forEach(g => {
          const data = genderData[g] || { total: 0, highRisk: 0, obesity: 0 };
          if (data.total > 0) {
              analysisData.push([
                  g, data.total, `${(data.total / totalRecords * 100).toFixed(2)}%`,
                  data.highRisk, `${(data.highRisk / data.total * 100).toFixed(2)}%`,
                  data.obesity, `${(data.obesity / data.total * 100).toFixed(2)}%`,
              ]);
          }
      });
      analysisData.push([]); 
      
      // Age Range Analysis
      analysisData.push(['Análisis de Riesgo por Rango de Edad' ]);
      analysisData.push(['Rango de Edad', 'Total', '% del Total', 'Riesgo Alto', '% Riesgo Alto' ]);
      const ageData = records.reduce((acc, rec) => {
          const age = rec.edad;
          const range = Object.keys(ageRanges).find(r => age >= ageRanges[r as keyof typeof ageRanges][0] && age <= ageRanges[r as keyof typeof ageRanges][1]) || 'Otro';
          if (!acc[range]) acc[range] = { total: 0, highRisk: 0 };
          acc[range].total++;
          const survey1Score = rec.survey1.map(s => (s.qA === 'si' ? 2 : 0) + (s.qB === 'si' ? 1 : 0) + (s.qC === 'si' ? 3 : 0) + (s.qD === 'si' ? 2 : 0) + (s.qE === 'si' ? 2 : 0)).reduce((a, b) => a + b, 0);
          const survey2Score = Object.values(rec.survey2).reduce((a, v) => a + parseInt(v || '0'), 0);
          if (survey1Score > 10 || survey2Score > 14) acc[range].highRisk++;
          return acc;
      }, {} as {[key: string]: {total: number, highRisk: number}});
      Object.keys(ageRanges).forEach(r => {
          const data = ageData[r] || { total: 0, highRisk: 0 };
          if(data.total > 0) analysisData.push([r, data.total, `${(data.total / totalRecords * 100).toFixed(2)}%`, data.highRisk, `${(data.total > 0 ? data.highRisk / data.total * 100 : 0).toFixed(2)}%`]);
      });
      analysisData.push([]);

      // Age and Gender analysis
      analysisData.push(['Análisis de Riesgo por Rango de Edad y Género']);
      analysisData.push(['Rango de Edad', 'Género', 'Total', 'Riesgo Alto', '% Riesgo Alto']);
      Object.keys(ageRanges).forEach(r => {
          genders.forEach(g => {
              const filteredRecords = records.filter(rec => {
                  const age = rec.edad;
                  const range = Object.keys(ageRanges).find(r => age >= ageRanges[r as keyof typeof ageRanges][0] && age <= ageRanges[r as keyof typeof ageRanges][1]) || 'Otro';
                  return range === r && rec.genero === g;
              });
              const total = filteredRecords.length;
              if (total > 0) {
                  const highRisk = filteredRecords.filter(rec => {
                      const survey1Score = rec.survey1.map(s => (s.qA === 'si' ? 2 : 0) + (s.qB === 'si' ? 1 : 0) + (s.qC === 'si' ? 3 : 0) + (s.qD === 'si' ? 2 : 0) + (s.qE === 'si' ? 2 : 0)).reduce((a, b) => a + b, 0);
                      const survey2Score = Object.values(rec.survey2).reduce((a, v) => a + parseInt(v || '0'), 0);
                      return survey1Score > 10 || survey2Score > 14;
                  }).length;
                  analysisData.push([r, g, total, highRisk, `${(highRisk / total * 100).toFixed(2)}%`]);
              }
          });
      });
      analysisData.push([]);


      // IMC Analysis
      analysisData.push(['Análisis de Índice de Masa Corporal (IMC)' ]);
      analysisData.push(['Clasificación', 'Total', '% del Total' ]);
      const imcData = records.reduce((acc, rec) => {
          const imc = rec.talla > 0 ? rec.peso / (rec.talla * rec.talla) : 0;
          let category = 'No calculado';
          if (imc < 18.5) category = 'Bajo Peso';
          else if (imc < 25) category = 'Peso Normal';
          else if (imc < 30) category = 'Sobrepeso';
          else if (imc >= 30) category = 'Obesidad';
          acc[category] = (acc[category] || 0) + 1;
          return acc;
      }, {} as {[key: string]: number});
      ['Bajo Peso', 'Peso Normal', 'Sobrepeso', 'Obesidad'].forEach(c => {
          const total = imcData[c] || 0;
          if(total > 0) analysisData.push([c, total, `${(total / totalRecords * 100).toFixed(2)}%`]);
      });
      analysisData.push([]); 

      // Apparent Risk & Disease Analysis by Area
      const createItemAnalysisByArea = (title: string, itemType: 'tipoRiesgo' | 'enfermedades') => {
          analysisData.push([title]);
          analysisData.push(['Área', 'Item', 'Conteo', '% en el Área']);
          const areaData = records.reduce((acc, rec) => {
              if (!acc[rec.area]) acc[rec.area] = { total: 0, items: {} };
              acc[rec.area].total++;
              rec[itemType]?.forEach(item => {
                  // @ts-ignore
                  acc[rec.area].items[item] = (acc[rec.area].items[item] || 0) + 1;
              });
              return acc;
          }, {} as any);

          Object.keys(areaData).forEach(area => {
              const { total, items } = areaData[area];
              Object.keys(items).forEach(item => {
                  const count = items[item];
                  analysisData.push([area, item, count, `${(count / total * 100).toFixed(2)}%`]);
              });
          });
          analysisData.push([]);
      };

      createItemAnalysisByArea('Análisis de Riesgos Aparentes por Área', 'tipoRiesgo');
      createItemAnalysisByArea('Análisis de Enfermedades / Riesgos Ergonómicos por Área', 'enfermedades');


      // Helper for Survey Analysis
      const createSurveyAnalysis = (title: string, recordsSlice: FormValues[]) => {
          const sliceTotal = recordsSlice.length;
          if (sliceTotal === 0) return;
          analysisData.push([title]);
          analysisData.push(['Zona Corporal', 'Puntaje Promedio', 'Pregunta A (si)', 'Pregunta B (si)', 'Pregunta C (si)', 'Pregunta D (si)', 'Pregunta E (si)']);
          zonasCorporales.forEach((zona, i) => {
              let totalScore = 0;
              const counts = { qA: 0, qB: 0, qC: 0, qD: 0, qE: 0 };
              recordsSlice.forEach(rec => {
                  const s = rec.survey1[i];
                  if (s.qA === 'si') {
                      counts.qA++; totalScore += 2;
                      if (s.qB === 'si') { counts.qB++; totalScore += 1; }
                      if (s.qC === 'si') { counts.qC++; totalScore += 3; }
                      if (s.qD === 'si') { counts.qD++; totalScore += 2; }
                      if (s.qE === 'si') { counts.qE++; totalScore += 2; }
                  }
              });
              analysisData.push([
                  zona, (totalScore / sliceTotal).toFixed(2),
                  `${counts.qA} (${(counts.qA / sliceTotal * 100).toFixed(2)}%)`, `${counts.qB} (${(counts.qB / sliceTotal * 100).toFixed(2)}%)`,
                  `${counts.qC} (${(counts.qC / sliceTotal * 100).toFixed(2)}%)`, `${counts.qD} (${(counts.qD / sliceTotal * 100).toFixed(2)}%)`,
                  `${counts.qE} (${(counts.qE / sliceTotal * 100).toFixed(2)}%)`,
              ]);
          });
          analysisData.push([]);
          
          analysisData.push([`Análisis de la Encuesta 2 (Riesgo por Bipedestación) - ${title.split(' - ')[1] || ''}`]);
          encuesta2Questions.forEach(q => {
              analysisData.push([`Pregunta: ${q.title}`]);
              const questionData = recordsSlice.reduce((acc, rec) => {
                  const value = rec.survey2[q.name];
                  acc[value] = (acc[value] || 0) + 1;
                  return acc;
              }, {} as {[key: string]: number});
              q.options.forEach(opt => {
                  const count = questionData[opt.value] || 0;
                  analysisData.push([`Puntos ${opt.value} (${opt.label})`, `${count} (${(count / sliceTotal * 100).toFixed(2)}%)`]);
              });
          });
          analysisData.push([]);
      }

      // Survey 1 & 2 analysis (Overall)
      createSurveyAnalysis('Análisis de Encuestas - General', records);

      // Survey 1 & 2 analysis by Segments
      genders.forEach(g => createSurveyAnalysis(`Análisis de Encuestas - Género: ${g}`, records.filter(r => r.genero === g)));
      Object.keys(ageRanges).forEach(r => {
          const filtered = records.filter(rec => {
              const age = rec.edad;
              const range = Object.keys(ageRanges).find(key => age >= ageRanges[key as keyof typeof ageRanges][0] && age <= ageRanges[key as keyof typeof ageRanges][1]) || 'Otro';
              return range === r;
          });
          createSurveyAnalysis(`Análisis de Encuestas - Rango de Edad: ${r}`, filtered);
      });
      areas.forEach(a => createSurveyAnalysis(`Análisis de Encuestas - Área: ${a}`, records.filter(r => r.area === a)));
      physicalLoads.forEach(l => createSurveyAnalysis(`Análisis de Encuestas - Carga Física: ${l}`, records.filter(r => r.tipoCargaFisica?.includes(l))));
      
      // Job risk analysis
      analysisData.push(['Análisis de Riesgo por Puesto de Trabajo']);
      analysisData.push(['Puesto', 'Total Asociados', 'Riesgo Alto', '% Riesgo Alto']);
      const jobData = records.reduce((acc, rec) => {
          const job = rec.puesto || 'No especificado';
          if (!acc[job]) acc[job] = { total: 0, highRisk: 0 };
          acc[job].total++;
          const survey1Score = rec.survey1.map(s => (s.qA === 'si' ? 2 : 0) + (s.qB === 'si' ? 1 : 0) + (s.qC === 'si' ? 3 : 0) + (s.qD === 'si' ? 2 : 0) + (s.qE === 'si' ? 2 : 0)).reduce((a, b) => a + b, 0);
          const survey2Score = Object.values(rec.survey2).reduce((a, v) => a + parseInt(v || '0'), 0);
          if (survey1Score > 10 || survey2Score > 14) acc[job].highRisk++;
          return acc;
      }, {} as {[key: string]: {total: number, highRisk: number}});
      Object.keys(jobData).forEach(job => {
          const data = jobData[job];
          analysisData.push([job, data.total, data.highRisk, `${(data.total > 0 ? data.highRisk / data.total * 100 : 0).toFixed(2)}%`]);
      });
      analysisData.push([]); 

      return XLSX.utils.aoa_to_sheet(analysisData);
  }

  const exportToExcel = async (recordsToExport: FormValues[], exportAll: boolean = false) => {
    if (recordsToExport.length === 0) {
      toast({ title: "Sin datos", description: "No hay registros para exportar.", variant: "destructive" });
      return;
    }
    // @ts-ignore
    if (typeof XLSX === 'undefined') {
        toast({ title: "Error", description: "La librería de exportación no está cargada.", variant: "destructive" });
        return;
    }
    
    toast({ title: "Exportando...", description: "Generando reporte de Excel. Esto puede tardar un momento." });
    
    const workbook = XLSX.utils.book_new();

    const headers = [
        'ID', 'Empresa', 'Asociado', 'Edad', 'Género', 'Peso (kg)', 'Talla (m)', 
        'Puesto', 'Tiempo en Puesto (años)', 'Tiempo en Empresa (años)', 'Área', 
        'Carga Física', 'Riesgos', 'Enfermedades'
    ];
    zonasCorporales.forEach(zona => {
        headers.push(`${zona} - Dolor?`, `${zona} - Persiste?`, `${zona} - Impide labor?`, `${zona} - Médico?`, `${zona} - Días perdidos?`);
    });
    encuesta2Questions.forEach(q => headers.push(q.title));
    headers.push('IMC', 'Clasificación IMC', 'Puntuación Riesgo Molestias', 'Puntuación Riesgo Bipedestación', 'Foto del Asociado', 'Código Foto', 'Evidencias', 'Código Evidencias');


    const createDataSheet = (records: FormValues[]) => {
        const data = records.map(rec => {
            const tallaM = rec.talla;
            const pesoKg = rec.peso;
            const imc = tallaM > 0 ? pesoKg / (tallaM * tallaM) : 0;
            let imcCategory = '';
            if (imc < 18.5) imcCategory = 'Bajo Peso';
            else if (imc < 25) imcCategory = 'Normal';
            else if (imc < 30) imcCategory = 'Sobrepeso';
            else imcCategory = 'Obesidad';
            
            const survey1Scores = rec.survey1.map(s => (s.qA === 'si' ? 2 : 0) + (s.qB === 'si' ? 1 : 0) + (s.qC === 'si' ? 3 : 0) + (s.qD === 'si' ? 2 : 0) + (s.qE === 'si' ? 2 : 0));
            const totalSurvey1Score = survey1Scores.reduce((a, b) => a + b, 0);
            const survey2Score = Object.values(rec.survey2).reduce((acc, value) => acc + parseInt(value || '0', 10), 0);

            const row: any[] = [
                rec.id, rec.empresa, rec.asociado, rec.edad, rec.genero, rec.peso, rec.talla,
                rec.puesto, rec.tiempoPuesto, rec.tiempoEmpresa, rec.area,
                rec.tipoCargaFisica?.join(', '), rec.tipoRiesgo?.join(', '), rec.enfermedades?.join(', ')
            ];

            rec.survey1.forEach(s => {
                row.push(s.qA, s.qB, s.qC, s.qD, s.qE);
            });

            encuesta2Questions.forEach(q => {
                const option = q.options.find(opt => opt.value === rec.survey2[q.name]);
                row.push(option ? `${option.value} (${option.label})` : rec.survey2[q.name]);
            });
            
            row.push(
                imc.toFixed(2),
                imcCategory,
                totalSurvey1Score,
                survey2Score,
                rec.fotoAsociado ? '(Copiar código y pegar en navegador para ver)' : '',
                rec.fotoAsociado || '',
                rec.fotoArea ? '(Copiar código y pegar en navegador para ver)' : '',
                rec.fotoArea || ''
            );
            return row;
        });
        return XLSX.utils.aoa_to_sheet([headers, ...data]);
    };

    if (exportAll) {
        // Group records by company
        const recordsByCompany: { [key: string]: FormValues[] } = recordsToExport.reduce((acc, record) => {
            const company = record.empresa || 'Sin Empresa';
            if (!acc[company]) {
                acc[company] = [];
            }
            acc[company].push(record);
            return acc;
        }, {} as { [key: string]: FormValues[] });

        // Create sheets for each company
        for (const companyName in recordsByCompany) {
            const companyRecords = recordsByCompany[companyName];
            
            // Data sheet for the company
            const rawDataWorksheet = createDataSheet(companyRecords);
            let safeCompanyName = companyName.replace(/[\*:\/\\?\[\]]/g, '_').substring(0, 31);
            XLSX.utils.book_append_sheet(workbook, rawDataWorksheet, safeCompanyName);

            // Analysis sheet for the company
            const analysisWorksheet = createAnalysisSheet(companyRecords);
            if (analysisWorksheet) {
                XLSX.utils.book_append_sheet(workbook, analysisWorksheet, `Análisis - ${safeCompanyName}`);
            }
        }
        
        // Optionally, add a general analysis sheet for all records
        const generalAnalysisSheet = createAnalysisSheet(recordsToExport);
        if (generalAnalysisSheet) {
            XLSX.utils.book_append_sheet(workbook, generalAnalysisSheet, "Análisis General");
        }

    } else {
        // Exporting a single record or a pre-filtered list
        const rawDataWorksheet = createDataSheet(recordsToExport);
        XLSX.utils.book_append_sheet(workbook, rawDataWorksheet, "Registro de Salud");

        const analysisWorksheet = createAnalysisSheet(recordsToExport);
        if (analysisWorksheet) {
          XLSX.utils.book_append_sheet(workbook, analysisWorksheet, "Análisis de Datos");
        }
    }
    
    XLSX.writeFile(workbook, "RegistrosSaludLaboral.xlsx");
    
    toast({ title: "Exportación Exitosa", description: "Los datos han sido exportados a Excel con análisis detallado." });
  };
  
  return (
    <>
      <Script src="https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js" strategy="lazyOnload" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UserIcon/> Información del Asociado</CardTitle>
            <CardDescription>Detalles generales del empleado y su entorno laboral. {editingId && <Badge variant="destructive" className="ml-2">Editando</Badge>}</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

            <div className="space-y-2">
                <Label htmlFor="empresa" className="flex items-center gap-2"><Building className="w-4 h-4" />Empresa</Label>
                 <div className="flex gap-2 items-center">
                    <Controller name="empresa" control={control} render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger><SelectValue placeholder="Seleccionar empresa..." /></SelectTrigger>
                            <SelectContent>
                            {companies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    )} />
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button type="button" variant="outline" size="icon" title="Eliminar empresa seleccionada" disabled={!empresaWatch}>
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
                            <AlertDialogDescription>
                            Esta acción eliminará permanentemente la empresa "{empresaWatch}" de la lista. No se puede deshacer.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteCompany}>Eliminar</AlertDialogAction>
                        </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
                <div className="flex gap-2">
                    <Input
                        type="text"
                        placeholder="Añadir nueva empresa"
                        value={newCompany}
                        onChange={(e) => setNewCompany(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCompany(); } }}
                    />
                    <Button type="button" onClick={handleAddCompany} variant="outline" size="icon" title="Añadir empresa"><PlusCircle className="w-4 h-4" /></Button>
                </div>
                 {form.formState.errors.empresa && <p className="text-sm text-destructive">{form.formState.errors.empresa.message}</p>}
            </div>
            
            {[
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
                {form.formState.errors[f.name as keyof FormValues] && <p className="text-sm text-destructive">{form.formState.errors[f.name as keyof FormValues]?.message}</p>}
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
              {form.formState.errors.genero && <p className="text-sm text-destructive">{form.formState.errors.genero.message}</p>}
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
            <div className="space-y-2">
              <Label htmlFor="fotoAsociado">Foto del Asociado</Label>
              <Input id="fotoAsociado" type="file" accept="image/*" onChange={handleImageChange('fotoAsociado')} className="file:text-primary file:font-semibold" />
              {fotoPreview && <Image src={fotoPreview} alt="Preview" width={100} height={100} className="rounded-full object-cover mt-2" />}
            </div>
            <div className="space-y-2 lg:col-span-2">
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
                {form.formState.errors.survey2?.[q.name] && <p className="text-sm text-destructive">{form.formState.errors.survey2[q.name]?.message}</p>}
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-center gap-4">
          <Button type="submit" size="lg" disabled={isSubmitting}>
             <Save className="mr-2"/> {editingId ? 'Actualizar Registro' : 'Guardar Registro'}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={resetForm}>
             {editingId ? 'Cancelar Edición' : 'Limpiar Formulario'}
          </Button>
        </div>
      </form>

      <Card className="mt-12">
        <CardHeader>
          <CardTitle>Registros Guardados</CardTitle>
          <CardDescription>
            Aquí puedes ver, editar y exportar los registros que has guardado localmente.
          </CardDescription>
        </CardHeader>
        <CardContent>
           {savedRecords.length > 0 ? (
             <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Asociado</TableHead>
                            <TableHead>Empresa</TableHead>
                            <TableHead>Puesto</TableHead>
                            <TableHead>Fecha de Registro</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {savedRecords.map(record => (
                            <TableRow key={record.id}>
                                <TableCell className="font-medium">{record.asociado}</TableCell>
                                <TableCell>{record.empresa}</TableCell>
                                <TableCell>{record.puesto}</TableCell>
                                <TableCell>{new Date(record.id!).toLocaleString()}</TableCell>
                                <TableCell className="text-right space-x-2">
                                   <Button variant="outline" size="icon" onClick={() => exportToExcel([record], false)} title="Exportar a Excel">
                                       <FileDown className="w-4 h-4" />
                                   </Button>
                                   <Button variant="outline" size="icon" onClick={() => handleEdit(record)} title="Editar">
                                       <Edit className="w-4 h-4" />
                                   </Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="destructive" size="icon" title="Eliminar">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Esta acción no se puede deshacer. Esto eliminará permanentemente el registro de {record.asociado}.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDelete(record.id!)}>Eliminar</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
             </div>
           ) : (
             <p className="text-muted-foreground">No hay registros guardados.</p>
           )}
        </CardContent>
        <CardFooter>
            <Button onClick={() => exportToExcel(savedRecords, true)} disabled={savedRecords.length === 0}>
                <FileDown className="mr-2"/> Exportar Todos a Excel (por Empresa)
            </Button>
        </CardFooter>
      </Card>
    </>
  );
}
