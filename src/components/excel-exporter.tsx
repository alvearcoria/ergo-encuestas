
"use client";

import React from 'react';
import Script from 'next/script';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';
import { FormValues, AppUser } from '@/lib/firebase-manager';

// This is a simplified version of the XLSX library interface
declare const XLSX: any;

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


export function ExcelExporter({ records, companyName, user, onExportAll }: { records: FormValues[], companyName: string, user: AppUser, onExportAll: () => Promise<{ [key: string]: FormValues[] }> }) {
    const { toast } = useToast();

    const getBipedScore = (record: FormValues) => 
        Object.values(record.survey2_biped).reduce((s, v) => s + (parseInt(v as string) || 0), 0);

    const createAnalysisSheet = (records: FormValues[]) => {
        const analysisData: any[] = [];
        const totalRecords = records.length;
        if (totalRecords === 0) return null;

        analysisData.push([{'Análisis General de Encuestas': 'Análisis Demográfico y de Riesgo'}]);
        analysisData.push(['', 'Total de Registros', totalRecords]);
        analysisData.push([]); 

        analysisData.push(['Análisis de Índice de Masa Corporal (IMC)' ]);
        analysisData.push(['Clasificación', 'Total', '% del Total' ]);
        const imcData = records.reduce((acc, rec) => {
            const talla = rec.subject.talla;
            const peso = rec.subject.peso;
            const imc = talla > 0 ? peso / (talla * talla) : 0;
            let category = 'No calculado';
            if (imc > 0) {
              if (imc < 18.5) category = 'Bajo Peso';
              else if (imc < 25) category = 'Peso Normal';
              else if (imc < 30) category = 'Sobrepeso';
              else category = 'Obesidad';
            }
            acc[category] = (acc[category] || 0) + 1;
            return acc;
        }, {} as {[key: string]: number});
        ['Bajo Peso', 'Peso Normal', 'Sobrepeso', 'Obesidad', 'No calculado'].forEach(c => {
            const total = imcData[c] || 0;
            if(total > 0) analysisData.push([c, total, `${(total / totalRecords * 100).toFixed(2)}%`]);
        });
        analysisData.push([]);

        // New analysis for Standing Risk Survey
        analysisData.push(['Análisis de Riesgo por Bipedestación']);
        analysisData.push(['Nivel de Riesgo', 'Total', '% del Total']);
        const bipedRiskData = records.reduce((acc, rec) => {
            const score = getBipedScore(rec);
            let category = 'Bajo';
            if (score >= 8 && score <= 14) category = 'Medio';
            else if (score >= 15) category = 'Alto';
            acc[category] = (acc[category] || 0) + 1;
            return acc;
        }, {} as {[key: string]: number});
        ['Bajo', 'Medio', 'Alto'].forEach(c => {
            const total = bipedRiskData[c] || 0;
            if (total > 0) analysisData.push([c, total, `${(total / totalRecords * 100).toFixed(2)}%`]);
        });
        analysisData.push([]);
        
        // @ts-ignore
        return XLSX.utils.aoa_to_sheet(analysisData);
    }

    const exportToExcel = async (isExportAll: boolean) => {
        toast({ title: "Exportando...", description: "Generando reporte de Excel. Esto puede tardar un momento." });
        
        if (typeof XLSX === 'undefined') {
            toast({ title: "Error", description: "La librería de exportación no está cargada.", variant: "destructive" });
            return;
        }
        
        const workbook = XLSX.utils.book_new();

        const headers = [
            'Empresa', 'Asociado', 'Edad', 'Género', 'Peso (kg)', 'Talla (m)', 
            'Puesto', 'Tiempo en Puesto', 'Tiempo en Empresa', 'Área', 
            'Tipo de actividad física en el puesto', 'Tipo de riesgo aparente', 'Enfermedades y Riesgos Ergonómicos',
            'IMC', 'Clasificación IMC', 'Puntuación Riesgo Molestias', 'Puntuación Riesgo Bipedestación', 'Foto del Asociado', 'Evidencias'
        ];
        zonasCorporales.forEach(zona => {
            headers.push(`${zona} - Dolor?`, `${zona} - Persiste?`, `${zona} - Impide labor?`, `${zona} - Médico?`, `${zona} - Días perdidos?`);
        });
        encuesta2Questions.forEach(q => headers.push(q.title));
        
        const createDataSheet = (recordsToProcess: FormValues[]) => {
            const data = recordsToProcess.map((rec) => {
                const { subject, context, risks, media, survey1_msk, survey2_biped } = rec;
                const imc = subject.talla > 0 ? subject.peso / (subject.talla * subject.talla) : 0;
                let imcCategory = '';
                if (imc > 0) {
                    if (imc < 18.5) imcCategory = 'Bajo Peso';
                    else if (imc < 25) imcCategory = 'Normal';
                    else if (imc < 30) imcCategory = 'Sobrepeso';
                    else imcCategory = 'Obesidad';
                }
                
                const survey1Score = survey1_msk.scoreTotal || survey1_msk.zonas.map(s => (s.qA === 'si' ? 2 : 0) + (s.qB === 'si' ? 1 : 0) + (s.qC === 'si' ? 3 : 0) + (s.qD === 'si' ? 2 : 0) + (s.qE === 'si' ? 2 : 0)).reduce((a, b) => a + b, 0);
                const survey2Score = survey2_biped.scoreTotal || Object.values(survey2_biped).reduce((acc, value) => acc + (parseInt(value, 10) || 0), 0);
                
                const formatTiempo = (tiempo: { valor: number; unidad: string; }) => {
                    if (!tiempo || typeof tiempo.valor === 'undefined') return '';
                    return `${tiempo.valor} ${tiempo.unidad}`;
                };

                const row: any[] = [
                    context.companyName, subject.asociado, subject.edad, subject.genero, subject.peso, subject.talla,
                    subject.puesto, formatTiempo(subject.tiempoPuesto), formatTiempo(subject.tiempoEmpresa), context.area,
                    risks.tipoCargaFisica?.join(', '), risks.tipoRiesgo?.join(', '), risks.enfermedades?.join(', '),
                    imc.toFixed(2), imcCategory, survey1Score, survey2Score,
                    media.fotoAsociado ? { t: "s", v: "Ver Foto", l: { Target: media.fotoAsociado, Tooltip: "Click para ver foto" } } : '',
                    media.fotoArea ? { t: "s", v: "Ver Evidencia", l: { Target: media.fotoArea, Tooltip: "Click para ver evidencia" } } : ''
                ];

                survey1_msk.zonas.forEach(s => row.push(s.qA, s.qB, s.qC, s.qD, s.qE));
                encuesta2Questions.forEach(q => {
                    const value = survey2_biped[q.name as keyof typeof survey2_biped];
                    const option = q.options.find(opt => opt.value === String(value));
                    row.push(option ? `${option.value} (${option.label})` : value);
                });
                return row;
            });
            return XLSX.utils.aoa_to_sheet([headers, ...data]);
        };

        if (isExportAll && user.role === 'admin') {
            const recordsByCompany = await onExportAll();
            for (const name in recordsByCompany) {
                const companyRecords = recordsByCompany[name];
                const safeName = name.replace(/[\*:\/\\?\[\]]/g, '_').substring(0, 20);
                XLSX.utils.book_append_sheet(workbook, createDataSheet(companyRecords), `Datos ${safeName}`);
                const analysisWorksheet = createAnalysisSheet(companyRecords);
                if (analysisWorksheet) {
                    XLSX.utils.book_append_sheet(workbook, analysisWorksheet, `Análisis ${safeName}`);
                }
            }
        } else {
            if (records.length === 0) {
              toast({ title: "Sin datos", description: "No hay registros para exportar.", variant: "destructive" });
              return;
            }
            XLSX.utils.book_append_sheet(workbook, createDataSheet(records), "Registro de Salud");
            const analysisWorksheet = createAnalysisSheet(records);
            if (analysisWorksheet) {
              XLSX.utils.book_append_sheet(workbook, analysisWorksheet, "Análisis de Datos");
            }
        }
        
        XLSX.writeFile(workbook, "RegistrosSaludLaboral.xlsx");
        toast({ title: "Exportación Exitosa", description: "Los datos han sido exportados a Excel." });
    };

    return (
        <>
            <Script src="https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js" strategy="lazyOnload" />
            <div className="flex flex-wrap gap-4">
                <Button onClick={() => exportToExcel(false)} disabled={records.length === 0}>
                    <FileDown className="mr-2"/> Exportar {companyName || 'Empresa Actual'} a Excel
                </Button>
                {user.role === 'admin' && (
                    <Button onClick={() => exportToExcel(true)}>
                        <FileDown className="mr-2"/> Exportar Todo (Admin)
                    </Button>
                )}
            </div>
        </>
    );
}
