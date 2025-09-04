
'use client';
import { useMemo } from "react";
import { FormValues } from "@/lib/firebase-manager";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, TooltipProps } from 'recharts';
import { GitCommit, Users, Cake, Activity, PersonStanding } from "lucide-react";
import { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Badge } from "./ui/badge";

interface AnalysisDashboardProps {
    records: FormValues[];
}

const ZONAS_CORPORALES = [
  "Cuello", "Espalda dorsal", "Espalda lumbar", "Hombros y brazos",
  "Codos y antebrazos", "Muñecas y manos", "Caderas, nalgas, muslos",
  "Rodillas y piernas", "Tobillos y pies"
];

const BIPED_QUESTIONS = {
  bipedestacion: "Tiempo de pie",
  postura: "Cambio de postura",
  superficie: "Superficie",
  calzado: "Calzado",
  espacio: "Espacio",
  malestares: "Malestares",
  pausas: "Pausas"
};

const CustomTooltip = ({ active, payload, label }: TooltipProps<ValueType, NameType>) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 bg-background border rounded-lg shadow-lg">
          <p className="font-bold">{label}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ color: p.color }}>
              {`${p.name}: ${p.value}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
};

const processAnalysis = (records: FormValues[], isSubAnalysis = false) => {
    if (records.length === 0) return null;

    // --- General Analysis ---
    const totalRecords = records.length;
    const totalAge = records.reduce((sum, r) => sum + r.subject.edad, 0);
    const avgAge = totalRecords > 0 ? (totalAge / totalRecords).toFixed(1) : '0';
    const genderCounts = records.reduce((acc, r) => {
        const gender = r.subject.genero || 'No especificado';
        acc[gender] = (acc[gender] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    const imcData = records.reduce((acc, rec) => {
        const talla = rec.subject.talla;
        const peso = rec.subject.peso;
        if (talla > 0 && peso > 0) {
            const imc = peso / (talla * talla);
            if (imc < 18.5) acc['Bajo Peso']++;
            else if (imc < 25) acc['Peso Normal']++;
            else if (imc < 30) acc['Sobrepeso']++;
            else acc['Obesidad']++;
        } else {
            acc['No Calculado']++;
        }
        return acc;
    }, { 'Bajo Peso': 0, 'Peso Normal': 0, 'Sobrepeso': 0, 'Obesidad': 0, 'No Calculado': 0 });
    const mskRiskData = ZONAS_CORPORALES.map((zona, index) => ({
        name: zona,
        'Personas con Dolor': records.filter(r => r.survey1_msk.zonas[index]?.qA === 'si').length,
    })).sort((a,b) => b['Personas con Dolor'] - a['Personas con Dolor']);

    const bipedRiskData = Object.entries(BIPED_QUESTIONS).map(([key, name]) => ({
        name,
        'Nivel 1 (Bajo)': records.filter(r => (r.survey2_biped as any)[key] === '1').length,
        'Nivel 2 (Medio)': records.filter(r => (r.survey2_biped as any)[key] === '2').length,
        'Nivel 3 (Alto)': records.filter(r => (r.survey2_biped as any)[key] === '3').length,
    }));
    
    // --- Grouping Function ---
    if (isSubAnalysis) {
        return { totalRecords, avgAge, genderCounts, imcData, mskRiskData, bipedRiskData, byJob: [], byArea: [], byAge: [] };
    }

    const groupData = (key: 'puesto' | 'area' | 'age_range') => {
        const getGroupKey = (record: FormValues): string => {
            if (key === 'puesto') return record.subject.puesto;
            if (key === 'area') return record.context.area;
            const age = record.subject.edad;
            if (age <= 25) return '18-25 años';
            if (age <= 35) return '26-35 años';
            if (age <= 45) return '36-45 años';
            return '46+ años';
        };

        const grouped = records.reduce((acc, record) => {
            const groupKey = getGroupKey(record);
            if (!acc[groupKey]) {
                acc[groupKey] = [];
            }
            acc[groupKey].push(record);
            return acc;
        }, {} as Record<string, FormValues[]>);

        return Object.entries(grouped).map(([groupName, groupRecords]) => {
            const subAnalysis = processAnalysis(groupRecords, true); // Prevent recursion
            return {
                name: groupName,
                total: groupRecords.length,
                avgAge: subAnalysis?.avgAge,
                genderCounts: subAnalysis?.genderCounts,
                bipedRiskData: subAnalysis?.bipedRiskData,
                topMskRisks: subAnalysis?.mskRiskData.filter(d => d['Personas con Dolor'] > 0).slice(0, 3) || [],
            };
        });
    };

    return {
        totalRecords, avgAge, genderCounts, imcData, mskRiskData, bipedRiskData,
        byJob: groupData('puesto'),
        byArea: groupData('area'),
        byAge: groupData('age_range'),
    };
};

export function AnalysisDashboard({ records }: AnalysisDashboardProps) {
    const analysis = useMemo(() => processAnalysis(records), [records]);

    if (!analysis) {
        return (
            <Card>
                <CardHeader><CardTitle>Sin Datos para Analizar</CardTitle></CardHeader>
                <CardContent><p className="text-muted-foreground">No hay registros suficientes en esta empresa para generar un análisis.</p></CardContent>
            </Card>
        );
    }
    
    const { totalRecords, avgAge, genderCounts, imcData, mskRiskData, bipedRiskData, byJob, byArea, byAge } = analysis;
    const imcPieData = Object.entries(imcData).filter(([, value]) => value > 0).map(([name, value]) => ({ name, value }));
    const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    const renderGroupedAnalysis = (data: ReturnType<typeof processAnalysis>['byJob']) => (
        <div className="space-y-6">
            {data.map(group => (
                <Card key={group.name} className="bg-muted/30">
                    <CardHeader>
                        <CardTitle>{group.name}</CardTitle>
                        <div className="text-sm text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 pt-1">
                            <span><strong>Total:</strong> {group.total}</span>
                            {group.avgAge && <span><strong>Edad Promedio:</strong> {group.avgAge}</span>}
                             <span><strong>Género:</strong> {Object.entries(group.genderCounts || {}).map(([g,c]) => `${g}: ${c}`).join(', ')}</span>
                        </div>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                            <h4 className="font-semibold mb-2 text-center">Riesgo por Bipedestación (Encuesta 2)</h4>
                            {group.bipedRiskData && (
                                <ResponsiveContainer width="100%" height={250}>
                                     <BarChart data={group.bipedRiskData} layout="vertical" margin={{ left: 20, right: 20 }}>
                                        <XAxis type="number" allowDecimals={false} />
                                        <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 10 }} />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                                        <Bar dataKey="Nivel 1 (Bajo)" stackId="a" fill="#00C49F" name="Bajo" />
                                        <Bar dataKey="Nivel 2 (Medio)" stackId="a" fill="#FFBB28" name="Medio" />
                                        <Bar dataKey="Nivel 3 (Alto)" stackId="a" fill="#FF8042" name="Alto" />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                         <div>
                            <h4 className="font-semibold mb-2 text-center">Principales Molestias Reportadas (Encuesta 1)</h4>
                            {group.topMskRisks.length > 0 ? (
                                <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                                    {group.topMskRisks.map(risk => (
                                        <li key={risk.name}>{risk.name} <Badge variant="destructive">{risk['Personas con Dolor']}</Badge></li>
                                    ))}
                                </ul>
                            ) : <p className="text-sm text-muted-foreground text-center pt-8">Sin molestias significativas reportadas.</p>}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );

    return (
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
          <TabsTrigger value="general">Análisis General</TabsTrigger>
          <TabsTrigger value="puesto">Por Puesto</TabsTrigger>
          <TabsTrigger value="area">Por Área</TabsTrigger>
          <TabsTrigger value="edad">Por Edad</TabsTrigger>
        </TabsList>
        
        <TabsContent value="general" className="mt-6">
             <div className="grid gap-8">
                 <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Encuestas</CardTitle>
                            <GitCommit className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent><div className="text-2xl font-bold">{totalRecords}</div></CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Edad Promedio</CardTitle>
                            <Cake className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent><div className="text-2xl font-bold">{avgAge} años</div></CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Género</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-sm space-y-1">
                              {Object.entries(genderCounts).map(([g, c]) => <p key={g}><span className="font-bold">{c}</span> {g}</p>)}
                          </div>
                        </CardContent>
                    </Card>
                 </div>
                <div className="grid gap-8 md:grid-cols-2">
                    <Card>
                        <CardHeader><CardTitle>Distribución de IMC</CardTitle></CardHeader>
                        <CardContent>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={imcPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                        {imcPieData.map((entry, index) => <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                                    </Pie>
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Riesgo General por Bipedestación</CardTitle></CardHeader>
                        <CardContent>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={bipedRiskData} layout="vertical" margin={{ left: 20, right: 20 }}>
                                    <XAxis type="number" />
                                    <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend />
                                    <Bar dataKey="Nivel 1 (Bajo)" stackId="a" fill="#00C49F" />
                                    <Bar dataKey="Nivel 2 (Medio)" stackId="a" fill="#FFBB28" />
                                    <Bar dataKey="Nivel 3 (Alto)" stackId="a" fill="#FF8042" />
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </div>
                <Card>
                    <CardHeader><CardTitle>Dolor Reportado por Zona Corporal (Total)</CardTitle></CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={400}>
                            <BarChart data={mskRiskData} layout="vertical" margin={{ top: 5, right: 30, left: 60, bottom: 5 }}>
                                <XAxis type="number" />
                                <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                <Bar dataKey="Personas con Dolor" fill="hsl(var(--primary))" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </TabsContent>

        <TabsContent value="puesto" className="mt-6">
            <Card>
                <CardHeader>
                    <CardTitle>Análisis por Puesto de Trabajo</CardTitle>
                    <CardDescription>Métricas de salud laboral agrupadas por el puesto de cada asociado.</CardDescription>
                </CardHeader>
                <CardContent>
                    {renderGroupedAnalysis(byJob)}
                </CardContent>
            </Card>
        </TabsContent>
        
        <TabsContent value="area" className="mt-6">
             <Card>
                <CardHeader>
                    <CardTitle>Análisis por Área de Trabajo</CardTitle>
                    <CardDescription>Métricas de salud laboral agrupadas por el área de trabajo de cada asociado.</CardDescription>
                </CardHeader>
                <CardContent>
                    {renderGroupedAnalysis(byArea)}
                </CardContent>
            </Card>
        </TabsContent>
        
        <TabsContent value="edad" className="mt-6">
             <Card>
                <CardHeader>
                    <CardTitle>Análisis por Rango de Edad</CardTitle>
                    <CardDescription>Métricas de salud laboral agrupadas por la edad de cada asociado.</CardDescription>
                </CardHeader>
                <CardContent>
                    {renderGroupedAnalysis(byAge)}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    );
}
