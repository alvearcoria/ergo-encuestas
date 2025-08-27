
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

    const createAnalysisSheet = (records: FormValues[]) => {
        const analysisData: any[] = [];
        const totalRecords = records.length;
        if (totalRecords === 0) return null;

        const ageRanges = { '18-29': [18, 29], '30-39': [30, 39], '40-49': [40, 49], '50+': [50, 150] };
      
        analysisData.push([{'Análisis General de Encuestas': 'Análisis Demográfico y de Riesgo'}]);
        analysisData.push(['', 'Total de Registros', totalRecords]);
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

        // More analysis can be added here following the previous structure...
        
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
            'ID', 'Empresa', 'Asociado', 'Edad', 'Género', 'Peso (kg)', 'Talla (m)', 
            'Puesto', 'Tiempo en Puesto (años)', 'Tiempo en Empresa (años)', 'Área', 
            'Carga Física', 'Riesgos', 'Enfermedades',
            'IMC', 'Clasificación IMC', 'Puntuación Riesgo Molestias', 'Puntuación Riesgo Bipedestación', 'Foto del Asociado', 'Evidencias'
        ];
        zonasCorporales.forEach(zona => {
            headers.push(`${zona} - Dolor?`, `${zona} - Persiste?`, `${zona} - Impide labor?`, `${zona} - Médico?`, `${zona} - Días perdidos?`);
        });
        encuesta2Questions.forEach(q => headers.push(q.title));
        
        const createDataSheet = (recordsToProcess: FormValues[]) => {
            const data = recordsToProcess.map(rec => {
                const imc = rec.talla > 0 ? rec.peso / (rec.talla * rec.talla) : 0;
                let imcCategory = '';
                if (imc < 18.5) imcCategory = 'Bajo Peso';
                else if (imc < 25) imcCategory = 'Normal';
                else if (imc < 30) imcCategory = 'Sobrepeso';
                else imcCategory = 'Obesidad';
                
                const totalSurvey1Score = rec.survey1.map(s => (s.qA === 'si' ? 2 : 0) + (s.qB === 'si' ? 1 : 0) + (s.qC === 'si' ? 3 : 0) + (s.qD === 'si' ? 2 : 0) + (s.qE === 'si' ? 2 : 0)).reduce((a, b) => a + b, 0);
                const survey2Score = Object.values(rec.survey2).reduce((acc, value) => acc + parseInt(value || '0', 10), 0);

                const row: any[] = [
                    rec.id, rec.empresa, rec.asociado, rec.edad, rec.genero, rec.peso, rec.talla,
                    rec.puesto, rec.tiempoPuesto, rec.tiempoEmpresa, rec.area,
                    rec.tipoCargaFisica?.join(', '), rec.tipoRiesgo?.join(', '), rec.enfermedades?.join(', '),
                    imc.toFixed(2), imcCategory, totalSurvey1Score, survey2Score,
                    rec.fotoAsociado ? { t: "s", v: "Ver Foto", l: { Target: rec.fotoAsociado, Tooltip: "Click para ver foto" } } : '',
                    rec.fotoArea ? { t: "s", v: "Ver Evidencia", l: { Target: rec.fotoArea, Tooltip: "Click para ver evidencia" } } : ''
                ];
                rec.survey1.forEach(s => row.push(s.qA, s.qB, s.qC, s.qD, s.qE));
                encuesta2Questions.forEach(q => {
                    const option = q.options.find(opt => opt.value === rec.survey2[q.name]);
                    row.push(option ? `${option.value} (${option.label})` : rec.survey2[q.name]);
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
