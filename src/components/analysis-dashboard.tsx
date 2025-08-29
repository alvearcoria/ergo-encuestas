
'use client';
import { useMemo } from "react";
import { FormValues } from "@/lib/firebase-manager";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, TooltipProps } from 'recharts';
import { GitCommit, Users, Cake, Weight } from "lucide-react";
import { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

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

export function AnalysisDashboard({ records }: AnalysisDashboardProps) {

    const analysis = useMemo(() => {
        if (records.length === 0) return null;

        const totalRecords = records.length;
        const totalAge = records.reduce((sum, r) => sum + r.subject.edad, 0);
        const avgAge = totalRecords > 0 ? (totalAge / totalRecords).toFixed(1) : 0;
        const genderCounts = records.reduce((acc, r) => {
            acc[r.subject.genero] = (acc[r.subject.genero] || 0) + 1;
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

        const mskRiskData = ZONAS_CORPORALES.map((zona, index) => {
            const count = records.filter(r => r.survey1_msk.zonas[index]?.qA === 'si').length;
            return { name: zona, 'Personas con Dolor': count };
        });

        const bipedRiskData = Object.entries(BIPED_QUESTIONS).map(([key, name]) => {
          const counts = records.reduce((acc, rec) => {
            // @ts-ignore
            const value = rec.survey2_biped[key];
            if (value) {
                acc[value] = (acc[value] || 0) + 1;
            }
            return acc;
          }, {} as Record<string, number>);

          return {
            name,
            'Nivel 1 (Bajo)': counts['1'] || 0,
            'Nivel 2 (Medio)': counts['2'] || 0,
            'Nivel 3 (Alto)': counts['3'] || 0,
          };
        });

        return { totalRecords, avgAge, genderCounts, imcData, mskRiskData, bipedRiskData };

    }, [records]);

    if (!analysis) {
        return (
            <Card>
                <CardHeader><CardTitle>Sin Datos para Analizar</CardTitle></CardHeader>
                <CardContent><p className="text-muted-foreground">No hay registros suficientes en esta empresa para generar un análisis.</p></CardContent>
            </Card>
        );
    }
    
    const { totalRecords, avgAge, genderCounts, imcData, mskRiskData, bipedRiskData } = analysis;

    const imcPieData = Object.entries(imcData).filter(([, value]) => value > 0).map(([name, value]) => ({ name, value }));
    const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    return (
        <div className="grid gap-8">
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Encuestas</CardTitle>
                        <GitCommit className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalRecords}</div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Edad Promedio</CardTitle>
                        <Cake className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{avgAge} años</div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Género</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-sm">
                            {Object.entries(genderCounts).map(([g, c]) => <p key={g}><span className="font-bold">{c}</span> {g}</p>)}
                        </div>
                    </CardContent>
                </Card>
             </div>

            <div className="grid gap-8 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Distribución de IMC</CardTitle>
                    </CardHeader>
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
                    <CardHeader>
                        <CardTitle>Riesgo por Bipedestación</CardTitle>
                    </CardHeader>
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
                <CardHeader>
                    <CardTitle>Dolor Reportado por Zona Corporal (Encuesta 1)</CardTitle>
                </CardHeader>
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
    );
}
