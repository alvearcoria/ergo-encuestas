
'use client';
import { useMemo, useState } from "react";
import { FormValues } from "@/lib/firebase-manager";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { ResponsiveContainer, Treemap, Tooltip, TooltipProps, BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "./ui/badge";
import { TrendingUp, Users, AlertTriangle, BarChart as BarChartIcon, User, Users2, PersonStanding, Building, Clock, Activity, ListChecks, HeartPulse } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";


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

const encuesta2Questions = [
    { name: 'bipedestacion', title: 'Tiempo de pie', options: [{ value: '1', label: '≤ 30 min' }, { value: '2', label: '> 30 min y ≤ 1 hora' }, { value: '3', label: '> 1 hora' }] },
    { name: 'postura', title: 'Posibilidad de cambiar postura', options: [{ value: '1', label: 'Frecuente' }, { value: '2', label: 'Algunas veces' }, { value: '3', label: 'No puede' }] },
    { name: 'superficie', title: 'Superficie de trabajo', options: [{ value: '1', label: 'Blanda' }, { value: '2', label: 'Firme' }, { value: '3', label: 'Dura' }] },
    { name: 'calzado', title: 'Calzado utilizado', options: [{ value: '1', label: 'Ergonómico' }, { value: '2', label: 'Aceptable' }, { value: '3', label: 'Inadecuado' }] },
    { name: 'espacio', title: 'Espacio para moverse', options: [{ value: '1', label: 'Amplio' }, { value: '2', label: 'Limitado' }, { value: '3', label: 'Muy reducido' }] },
    { name: 'malestares', title: 'Malestares reportados', options: [{ value: '1', label: 'Ninguno' }, { value: '2', label: 'Ocasional' }, { value: '3', label: 'Frecuente' }] },
    { name: 'pausas', title: 'Pausas', options: [{ value: '1', label: 'Planeadas' }, { value: '2', label: 'No programadas' }, { value: '3', label: 'No tiene' }] },
] as const;

interface AnalysisDashboardProps {
    records: FormValues[];
}

interface TreemapNode {
    name: string;
    size: number;
    men: number;
    women: number;
    other: number;
    children?: TreemapNode[];
}

interface DescriptiveAnalysis {
    [area: string]: {
        [puesto: string]: {
            total: number;
            gender: { masculino: number; femenino: number; otro: number };
            avgAge: number;
            avgBipedRisk: number;
            topComplaints: { name: string; count: number }[];
        }
    }
}

const COLORS = ['#8889DD', '#9597E4', '#8DC77B', '#A5D297', '#E2CF45', '#F8C12D', '#FFB3B3', '#FF8F8F', '#FF6B6B'];
const GENDER_COLORS = { masculino: '#3b82f6', femenino: '#ec4899', otro: '#a855f7' };


const CustomTooltip = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload as any;
        const name = data.name;
        const total = data.root.men + data.root.women + data.root.other;
        const men = data.root.men;
        const women = data.root.women;
        const other = data.root.other;

        return (
            <div className="p-3 bg-background/90 border rounded-lg shadow-lg">
                <p className="font-bold text-lg mb-2">{name}</p>
                <p className="text-sm"><strong>Total Encuestados:</strong> {total}</p>
                <p className="text-sm"><strong>Hombres:</strong> {men}</p>
                <p className="text-sm"><strong>Mujeres:</strong> {women}</p>
                 {other > 0 && <p className="text-sm"><strong>Otro:</strong> {other}</p>}
            </div>
        );
    }
    return null;
};

const ComplaintTooltip = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="p-3 bg-background/90 border rounded-lg shadow-lg">
          <p className="font-bold text-lg mb-2">{data.name}</p>
          <p className="text-sm"><strong>Total de Molestias:</strong> {data.value}</p>
        </div>
      );
    }
    return null;
  };

const getMskScore = (record: FormValues) => 
    record.survey1_msk.zonas.reduce((sum, zona) => {
        let score = 0;
        if(zona.qA === 'si') score += 2;
        if(zona.qB === 'si') score += 1;
        if(zona.qC === 'si') score += 3;
        if(zona.qD === 'si') score += 2;
        if(zona.qE === 'si') score += 2;
        return sum + score;
    }, 0);

const getBipedScore = (record: FormValues) => 
    Object.values(record.survey2_biped).reduce((s, v) => s + (parseInt(v as string) || 0), 0);

const getAgeRange = (age: number) => {
    if (age <= 25) return '18-25 años';
    if (age <= 35) return '26-35 años';
    if (age <= 45) return '36-45 años';
    return '46+ años';
};

const getSeniorityInYears = (tiempo?: { valor: number; unidad: string }): number => {
    if (!tiempo || typeof tiempo.valor !== 'number') return 0;
    switch (tiempo.unidad) {
        case 'dias':
            return tiempo.valor / 365;
        case 'meses':
            return tiempo.valor / 12;
        case 'años':
            return tiempo.valor;
        default:
            return 0;
    }
};

const getSeniorityRange = (years: number): string => {
    if (years < 1) return '< 1 año';
    if (years <= 3) return '1-3 años';
    if (years <= 5) return '3-5 años';
    if (years <= 10) return '5-10 años';
    return '> 10 años';
};


const processDataForTreemap = (records: FormValues[], groupBy: 'area' | 'age'): TreemapNode[] => {
    const getGroupKey = (record: FormValues): string => {
        if (groupBy === 'age') {
            return getAgeRange(record.subject.edad);
        }
        return record.context.area;
    };
    
    const groupedByTopLevel = records.reduce((acc, record) => {
        const groupKey = getGroupKey(record);
        if (!acc[groupKey]) {
            acc[groupKey] = [];
        }
        acc[groupKey].push(record);
        return acc;
    }, {} as Record<string, FormValues[]>);


    return Object.entries(groupedByTopLevel).map(([groupName, groupRecords]) => {
        const groupedByJob = groupRecords.reduce((acc, record) => {
            const jobKey = record.subject.puesto;
            if (!acc[jobKey]) {
                acc[jobKey] = { name: jobKey, size: 0, men: 0, women: 0, other: 0 };
            }
            acc[jobKey].size++;
            if (record.subject.genero === 'masculino') acc[jobKey].men++;
            else if (record.subject.genero === 'femenino') acc[jobKey].women++;
            else acc[jobKey].other++;
            return acc;
        }, {} as Record<string, Omit<TreemapNode, 'children'>>);

        const totalMen = Object.values(groupedByJob).reduce((sum, job) => sum + job.men, 0);
        const totalWomen = Object.values(groupedByJob).reduce((sum, job) => sum + job.women, 0);
        const totalOther = Object.values(groupedByJob).reduce((sum, job) => sum + job.other, 0);

        return {
            name: groupName,
            size: groupRecords.length,
            men: totalMen,
            women: totalWomen,
            other: totalOther,
            children: Object.values(groupedByJob),
        };
    });
};

const processDescriptiveAnalysis = (records: FormValues[]): DescriptiveAnalysis => {
    const groupedByAreaAndPuesto = records.reduce((acc, record) => {
        const { area } = record.context;
        const { puesto } = record.subject;
        if (!acc[area]) acc[area] = {};
        if (!acc[area][puesto]) acc[area][puesto] = [];
        acc[area][puesto].push(record);
        return acc;
    }, {} as Record<string, Record<string, FormValues[]>>);

    const result: DescriptiveAnalysis = {};

    for (const area in groupedByAreaAndPuesto) {
        result[area] = {};
        for (const puesto in groupedByAreaAndPuesto[area]) {
            const group = groupedByAreaAndPuesto[area][puesto];
            const total = group.length;

            const gender = group.reduce((acc, r) => {
                acc[r.subject.genero as 'masculino'|'femenino'|'otro']++;
                return acc;
            }, { masculino: 0, femenino: 0, otro: 0 });

            const avgAge = group.reduce((sum, r) => sum + r.subject.edad, 0) / total;
            
            const avgBipedRisk = group.reduce((sum, r) => sum + getBipedScore(r), 0) / total;

            const complaintCounts = group.flatMap(r => r.survey1_msk.zonas)
                .reduce((acc, zona, index) => {
                    if (zona.qA === 'si') {
                        const zonaName = zonasCorporales[index % 9];
                        acc[zonaName] = (acc[zonaName] || 0) + 1;
                    }
                    return acc;
                }, {} as Record<string, number>);

            const topComplaints = Object.entries(complaintCounts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([name, count]) => ({ name, count }));

            result[area][puesto] = {
                total,
                gender,
                avgAge: parseFloat(avgAge.toFixed(1)),
                avgBipedRisk: parseFloat(avgBipedRisk.toFixed(2)),
                topComplaints
            };
        }
    }
    return result;
};


const ColorLegend = ({ data, colors }: { data: { name: string }[], colors: string[] }) => (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 pt-4">
        {data.map((entry, index) => (
            <div key={`item-${index}`} className="flex items-center gap-2">
                <div
                    className="h-4 w-4 rounded-sm"
                    style={{ backgroundColor: colors[index % colors.length] }}
                />
                <span className="text-sm text-muted-foreground">{entry.name}</span>
            </div>
        ))}
    </div>
);

const StatCard = ({ title, value, icon: Icon, subValue }: { title: string; value: string; icon: React.ElementType, subValue?: string }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      {subValue && <p className="text-xs text-muted-foreground">{subValue}</p>}
    </CardContent>
  </Card>
);

export function AnalysisDashboard({ records }: AnalysisDashboardProps) {
    const [activeTab, setActiveTab] = useState('visual');
    const [openAccordionItems, setOpenAccordionItems] = useState<string[]>([]);
    const [openVisualItems, setOpenVisualItems] = useState<string[]>(['global-stats', 'seniority-analysis']);

    const [isDrilldownOpen, setIsDrilldownOpen] = useState(false);
    const [drilldownData, setDrilldownData] = useState<FormValues[]>([]);
    const [drilldownTitle, setDrilldownTitle] = useState('');


    const treemapDataByArea = useMemo(() => processDataForTreemap(records, 'area'), [records]);
    const treemapDataByAge = useMemo(() => processDataForTreemap(records, 'age'), [records]);
    const descriptiveAnalysis = useMemo(() => processDescriptiveAnalysis(records), [records]);

    const summaryStats = useMemo(() => {
        if (!records || records.length === 0) return null;

        const totalSurveys = records.length;
        
        const genderDistribution = records.reduce((acc, rec) => {
            const gender = rec.subject.genero || 'otro';
            acc[gender as 'masculino' | 'femenino' | 'otro'] = (acc[gender as 'masculino' | 'femenino' | 'otro'] || 0) + 1;
            return acc;
        }, {} as Record<'masculino' | 'femenino' | 'otro', number>);

        const genderChartData = [
            { name: 'Hombres', value: genderDistribution.masculino || 0, color: GENDER_COLORS.masculino },
            { name: 'Mujeres', value: genderDistribution.femenino || 0, color: GENDER_COLORS.femenino },
            { name: 'Otro', value: genderDistribution.otro || 0, color: GENDER_COLORS.otro },
        ].filter(item => item.value > 0);


        const getAverageScoresByGroup = (key: 'area' | 'genero' | 'age_range') => {
            const groups = records.reduce((acc, rec) => {
                let groupKey: string;
                if (key === 'age_range') {
                    groupKey = getAgeRange(rec.subject.edad);
                } else if (key === 'area') {
                    groupKey = rec.context.area;
                } else {
                    groupKey = rec.subject.genero;
                }

                if (!acc[groupKey]) acc[groupKey] = { mskScores: [], bipedScores: [], count: 0 };
                acc[groupKey].mskScores.push(getMskScore(rec));
                acc[groupKey].bipedScores.push(getBipedScore(rec));
                acc[groupKey].count++;
                return acc;
            }, {} as Record<string, { mskScores: number[], bipedScores: number[], count: number }>);
            
            return Object.entries(groups).map(([name, data]) => ({
                name,
                avgMsk: data.mskScores.reduce((a,b)=>a+b,0) / data.count,
                avgBiped: data.bipedScores.reduce((a,b)=>a+b,0) / data.count,
                count: data.count,
            }));
        };
        
        const areaScores = getAverageScoresByGroup('area');
        const genderScores = getAverageScoresByGroup('genero');
        const ageScores = getAverageScoresByGroup('age_range');

        const top3MskAreas = [...areaScores].sort((a,b) => b.avgMsk - a.avgMsk).slice(0,3).map(a => `${a.name} (${a.avgMsk.toFixed(1)}) | ${a.count} personas`).join(', ');
        const top3BipedAreas = [...areaScores].sort((a,b) => b.avgBiped - a.avgBiped).slice(0,3).map(a => `${a.name} (${a.avgBiped.toFixed(1)}) | ${a.count} personas`).join(', ');

        const highestMskGender = [...genderScores].sort((a,b) => b.avgMsk - a.avgMsk)[0];
        const highestBipedGender = [...genderScores].sort((a,b) => b.avgBiped - a.avgBiped)[0];
        
        const highestMskAge = [...ageScores].sort((a,b) => b.avgMsk - a.avgMsk)[0];
        const highestBipedAge = [...ageScores].sort((a,b) => b.avgBiped - a.avgBiped)[0];
        
        const persistentPainCount = records.filter(r => r.survey1_msk.zonas.some(z => z.qB === 'si')).length;

        return {
            totalSurveys,
            genderChartData,
            top3MskAreas,
            top3BipedAreas,
            highestMskGender: `${highestMskGender?.name || 'N/A'}`,
            highestBipedGender: `${highestBipedGender?.name || 'N/A'}`,
            highestMskGenderValue: `Puntaje Prom: ${(highestMskGender?.avgMsk || 0).toFixed(1)} (${highestMskGender?.count} personas)`,
            highestBipedGenderValue: `Puntaje Prom: ${(highestBipedGender?.avgBiped || 0).toFixed(1)} (${highestBipedGender?.count} personas)`,
            highestMskAge: `${highestMskAge?.name || 'N/A'}`,
            highestBipedAge: `${highestBipedAge?.name || 'N/A'}`,
            highestMskAgeValue: `Puntaje Prom: ${(highestMskAge?.avgMsk || 0).toFixed(1)} (${highestMskAge?.count} personas)`,
            highestBipedAgeValue: `Puntaje Prom: ${(highestBipedAge?.avgBiped || 0).toFixed(1)} (${highestBipedAge?.count} personas)`,
            persistentPainCount,
            persistentPainPercentage: totalSurveys > 0 ? (persistentPainCount / totalSurveys * 100).toFixed(1) : 0,
        };

    }, [records]);


    const globalStats = useMemo(() => {
        if (!records || records.length === 0) return null;

        const totalRecords = records.length;

        // Survey 1: MSK scores
        const mskScores = records.map(getMskScore);
        const mskScoreCounts = mskScores.reduce((acc, score) => {
            acc[score] = (acc[score] || 0) + 1;
            return acc;
        }, {} as Record<number, number>);
        const allMskScores = Object.entries(mskScoreCounts)
            .sort((a,b) => parseInt(a[0]) - parseInt(b[0]))
            .map(([score, count]) => ({ score: parseInt(score), count }));

        // Survey 2: Biped risk
        const bipedScores = records.map(getBipedScore);
        const bipedRiskDistribution = bipedScores.reduce((acc, score) => {
            if (score === 7) acc.bajo++;
            else if (score >= 8 && score <= 14) acc.medio++;
            else if (score >= 15) acc.alto++;
            return acc;
        }, { bajo: 0, medio: 0, alto: 0 });
        
        const bipedRiskChartData = [
            { name: 'Bajo (7)', total: bipedRiskDistribution.bajo, '%': (bipedRiskDistribution.bajo / totalRecords * 100).toFixed(1) },
            { name: 'Medio (8-14)', total: bipedRiskDistribution.medio, '%': (bipedRiskDistribution.medio / totalRecords * 100).toFixed(1) },
            { name: 'Alto (15-21)', total: bipedRiskDistribution.alto, '%': (bipedRiskDistribution.alto / totalRecords * 100).toFixed(1) },
        ];
        
        // Survey 1: Top complaints
        const complaintCounts = records.flatMap(r => 
            r.survey1_msk.zonas.map((zona, index) => ({
                zona,
                zonaName: zonasCorporales[index % 9],
            }))
        ).reduce((acc, { zona, zonaName }) => {
            if (zona.qA === 'si') {
                if (!acc[zonaName]) {
                    acc[zonaName] = { name: zonaName, value: 0 };
                }
                acc[zonaName].value++;
            }
            return acc;
        }, {} as Record<string, { name: string; value: number; }>);
    
        const topComplaintsChartData = Object.values(complaintCounts)
            .filter(item => item.value > 0)
            .sort((a, b) => b.value - a.value);

        const totalComplaints = topComplaintsChartData.reduce((sum, item) => sum + item.value, 0);

        // Survey 1: Complaints by Area
        const { complaintsByArea } = records.reduce((acc, r) => {
            const area = r.context.area;
            
            // Complaints by area
            if (!acc.complaintsByArea[area]) {
                acc.complaintsByArea[area] = { name: area, value: 0 };
            }
            const complaintCount = r.survey1_msk.zonas.filter(z => z.qA === 'si').length;
            if (complaintCount > 0) {
                acc.complaintsByArea[area].value += complaintCount;
            }
            
            return acc;
        }, {
            complaintsByArea: {} as Record<string, { name: string; value: number }>,
        });


        const finalComplaintsByArea = Object.values(complaintsByArea)
            .filter(item => item.value > 0)
            .sort((a, b) => b.value - a.value);

        // Survey 2: Detailed Breakdown
        const survey2Breakdown = encuesta2Questions.map(q => {
            const counts = records.reduce((acc, record) => {
                const answerValue = record.survey2_biped[q.name];
                acc[answerValue] = (acc[answerValue] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            const chartData = q.options.map(opt => ({
                name: opt.label,
                value: opt.value,
                total: counts[opt.value] || 0,
            }));

            return {
                question: q.title,
                questionKey: q.name,
                chartData,
            };
        });

        // Survey 1: Detailed Breakdown
        const survey1Breakdown = zonasCorporales.map((zonaName, zonaIndex) => {
            const questionsData = preguntasPorZona.map(pregunta => {
                const yesCount = records.filter(r => r.survey1_msk.zonas[zonaIndex]?.[pregunta.key as 'qA'|'qB'|'qC'|'qD'|'qE'] === 'si').length;
                return {
                    questionKey: pregunta.key,
                    yesCount
                };
            });
            return {
                zonaName,
                questions: questionsData
            };
        });


        return { allMskScores, bipedRiskChartData, topComplaintsChartData, complaintsByAreaChartData: finalComplaintsByArea, totalRecords, totalComplaints, survey2Breakdown, survey1Breakdown };
    }, [records]);
    
    const seniorityAnalysis = useMemo(() => {
        if (!records || records.length === 0) return null;

        const dataBySeniority = records.reduce((acc, rec) => {
            const yearsInCompany = getSeniorityInYears(rec.subject.tiempoEmpresa);
            const seniorityRange = getSeniorityRange(yearsInCompany);

            if (!acc[seniorityRange]) {
                acc[seniorityRange] = { mskComplaints: 0, bipedScores: [], count: 0 };
            }

            const complaintsCount = rec.survey1_msk.zonas.filter(z => z.qA === 'si').length;
            acc[seniorityRange].mskComplaints += complaintsCount;
            acc[seniorityRange].bipedScores.push(getBipedScore(rec));
            acc[seniorityRange].count++;

            return acc;
        }, {} as Record<string, { mskComplaints: number, bipedScores: number[], count: number }>);

        const orderedRanges = ['< 1 año', '1-3 años', '3-5 años', '5-10 años', '> 10 años'];

        const chartData = orderedRanges.map(range => {
            const data = dataBySeniority[range];
            if (!data) return { name: range, totalComplaints: 0, avgBipedScore: 0, employeeCount: 0 };
            
            const avgBipedScore = data.bipedScores.reduce((a, b) => a + b, 0) / data.count;
            return {
                name: range,
                totalComplaints: data.mskComplaints,
                avgBipedScore: parseFloat(avgBipedScore.toFixed(2)),
                employeeCount: data.count,
            };
        }).filter(item => item.employeeCount > 0);

        return { chartData };

    }, [records]);

    const handleBarClick = (data: any) => {
        if (data && data.name) {
          setActiveTab('descriptive');
          setOpenAccordionItems(prev => {
            const newItems = new Set(prev);
            newItems.add(data.name);
            return Array.from(newItems);
          });
        }
    };
    
    const handleBipedChartClick = (data: any, questionKey: any, questionTitle: string) => {
        if (!data || !data.value) return;
        
        const filteredRecords = records.filter(r => r.survey2_biped[questionKey as keyof typeof r.survey2_biped] === data.value);

        setDrilldownData(filteredRecords);
        setDrilldownTitle(`${questionTitle}: ${data.name}`);
        setIsDrilldownOpen(true);
    };


    if (!records || records.length === 0) {
        return (
            <Card className="print-card">
                <CardHeader><CardTitle>Sin Datos para Analizar</CardTitle></CardHeader>
                <CardContent><p className="text-muted-foreground">No hay registros en esta empresa para generar un análisis.</p></CardContent>
            </Card>
        );
    }
    
    const getRiskCategory = (score: number) => {
        if (score <= 10) return <Badge variant="default">Bajo</Badge>;
        if (score <= 16) return <Badge className="bg-yellow-500 text-black hover:bg-yellow-500/80">Medio</Badge>;
        return <Badge variant="destructive">Alto</Badge>;
    };

    return (
        <div className="space-y-8">
            <Dialog open={isDrilldownOpen} onOpenChange={setIsDrilldownOpen}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>{drilldownTitle}</DialogTitle>
                        <DialogDescription>
                            Lista de empleados que coinciden con el criterio seleccionado. Se encontraron {drilldownData.length} registros.
                        </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="h-96">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Asociado</TableHead>
                                    <TableHead>Área</TableHead>
                                    <TableHead>Puesto</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {drilldownData.map(record => (
                                    <TableRow key={record.id}>
                                        <TableCell className="font-medium">{record.subject.asociado}</TableCell>
                                        <TableCell>{record.context.area}</TableCell>
                                        <TableCell>{record.subject.puesto}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </DialogContent>
            </Dialog>

            {summaryStats && (
                 <Card className="pdf-section print-card">
                    <CardHeader>
                        <CardTitle>Indicadores Clave</CardTitle>
                        <CardDescription>Resumen de los hallazgos más importantes de las encuestas realizadas.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Encuestas</CardTitle>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent className="flex flex-col items-center justify-center">
                               <div className="text-4xl font-bold my-4">{summaryStats.totalSurveys}</div>
                               <div style={{ width: '100%', height: 120 }}>
                                  <ResponsiveContainer>
                                     <PieChart>
                                        <Pie data={summaryStats.genderChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={30} outerRadius={50} paddingAngle={2}>
                                          {summaryStats.genderChartData.map((entry) => (
                                              <Cell key={`cell-${entry.name}`} fill={entry.color} />
                                          ))}
                                        </Pie>
                                        <Tooltip formatter={(value, name) => [`${value} (${(value / summaryStats.totalSurveys * 100).toFixed(1)}%)`, name]} />
                                     </PieChart>
                                  </ResponsiveContainer>
                               </div>
                                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4 text-xs">
                                  {summaryStats.genderChartData.map(entry => (
                                      <div key={entry.name} className="flex items-center gap-2">
                                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                          <span>{entry.name}: <strong>{entry.value}</strong></span>
                                      </div>
                                  ))}
                               </div>
                            </CardContent>
                        </Card>
                        <StatCard
                            title="Áreas con mayor puntaje de Molestias Musculoesqueléticas"
                            value="Top 3"
                            icon={TrendingUp}
                            subValue={summaryStats.top3MskAreas}
                        />
                         <StatCard
                            title="Areas con mayor puntaje en encuesta de bipedestacion"
                            value="Top 3"
                            icon={TrendingUp}
                            subValue={summaryStats.top3BipedAreas}
                        />
                         <StatCard
                            title="Genero con mayor queja por molestias musculoesqueléticas"
                            value={summaryStats.highestMskGender}
                            icon={User}
                            subValue={summaryStats.highestMskGenderValue}
                        />
                        <StatCard
                            title="Genero que reporta mayor puntaje en encuesta de bipedestacion"
                            value={summaryStats.highestBipedGender}
                            icon={User}
                            subValue={summaryStats.highestBipedGenderValue}
                        />
                         <StatCard
                            title="Edad con mayor puntaje en Molestias Musculoesqueléticas"
                            value={summaryStats.highestMskAge}
                            icon={Users2}
                            subValue={summaryStats.highestMskAgeValue}
                        />
                         <StatCard
                            title="Edad con mayor puntaje en encuesta de bipedestacion"
                            value={summaryStats.highestBipedAge}
                            icon={Users2}
                            subValue={summaryStats.highestBipedAgeValue}
                        />
                        <StatCard
                            title="Empleados con Dolor Persistente"
                            value={`${summaryStats.persistentPainCount}`}
                            icon={Activity}
                            subValue={`${summaryStats.persistentPainPercentage}% del total`}
                        />
                    </CardContent>
                </Card>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full no-print">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="visual">Análisis Visual</TabsTrigger>
                    <TabsTrigger value="descriptive">Análisis Descriptivo</TabsTrigger>
                </TabsList>
            </Tabs>
            
            <div className="space-y-4">
                <div className={cn('visual-content', activeTab !== 'visual' && 'sr-only')}>
                    <Accordion type="multiple" value={openVisualItems} onValueChange={setOpenVisualItems} className="w-full space-y-4">
                        {globalStats && (
                            <AccordionItem value="global-stats" className="border-none pdf-section">
                                <Card className="print-card">
                                    <AccordionTrigger className="p-6 text-xl font-semibold no-print">
                                        <div className="text-left">
                                            <CardTitle>Estadísticas Globales y Principales Molestias</CardTitle>
                                            <CardDescription className="mt-2">Resumen cuantitativo de las encuestas y desglose de las zonas con más dolor reportado.</CardDescription>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-6 pt-0">
                                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                                            <Card className="xl:col-span-2">
                                                <CardHeader>
                                                    <CardTitle>Resultados Globales de Encuestas</CardTitle>
                                                    <CardDescription>Resumen cuantitativo de los resultados para los {globalStats.totalRecords} registros.</CardDescription>
                                                </CardHeader>
                                                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                    <div className="space-y-4">
                                                        <h3 className="font-semibold">Resultados Encuesta 1: Molestias Músculo-Esqueléticas</h3>
                                                        <p className="text-sm text-muted-foreground">Total de empleados por puntuación obtenida.</p>
                                                        <div className="w-full">
                                                            <Table>
                                                                <TableHeader><TableRow><TableHead>Puntuación</TableHead><TableHead className="text-right">Nº de Empleados</TableHead></TableRow></TableHeader>
                                                                <TableBody>
                                                                    {globalStats.allMskScores.map(item => (
                                                                        <TableRow key={item.score}><TableCell>{item.score} puntos</TableCell><TableCell className="text-right">{item.count}</TableCell></TableRow>
                                                                    ))}
                                                                </TableBody>
                                                            </Table>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <h3 className="font-semibold mb-2">Resultados Encuesta 2: Riesgo por Bipedestación</h3>
                                                        <p className="text-sm text-muted-foreground mb-4">Distribución de niveles de riesgo.</p>
                                                        <div style={{ width: '100%', height: 200 }}>
                                                            <ResponsiveContainer>
                                                                <BarChart data={globalStats.bipedRiskChartData} layout="vertical" margin={{ left: 10, right: 30 }}>
                                                                    <CartesianGrid strokeDasharray="3 3" />
                                                                    <XAxis type="number" />
                                                                    <YAxis type="category" dataKey="name" width={80} />
                                                                    <Tooltip formatter={(value, name) => [`${value} (${globalStats.bipedRiskChartData.find(d => d.total === value)?.['%'] || 0}%)`, 'Total']} />
                                                                    <Bar dataKey="total" fill="hsl(var(--primary))" background={{ fill: '#eee' }} />
                                                                </BarChart>
                                                            </ResponsiveContainer>
                                                        </div>
                                                        <Table className="mt-4">
                                                            <TableHeader>
                                                                <TableRow>
                                                                    <TableHead>Nivel de Riesgo</TableHead>
                                                                    <TableHead className="text-right">Nº Empleados</TableHead>
                                                                    <TableHead className="text-right">Porcentaje</TableHead>
                                                                </TableRow>
                                                            </TableHeader>
                                                            <TableBody>
                                                                {globalStats.bipedRiskChartData.map(item => (
                                                                    <TableRow key={item.name}>
                                                                        <TableCell>{item.name}</TableCell>
                                                                        <TableCell className="text-right">{item.total}</TableCell>
                                                                        <TableCell className="text-right">{item['%']}%</TableCell>
                                                                    </TableRow>
                                                                ))}
                                                            </TableBody>
                                                        </Table>
                                                    </div>
                                                </CardContent>
                                            </Card>

                                            <Card>
                                                <CardHeader>
                                                    <CardTitle className="flex items-center gap-2">
                                                        <PersonStanding /> Principales Molestias
                                                        <Badge variant="secondary">{globalStats.totalComplaints} Molestias</Badge>
                                                    </CardTitle>
                                                    <CardDescription>
                                                        Distribución de las zonas corporales con dolor.
                                                        <span className="block mt-1 text-xs">Nota: El número total representa la suma de todas las quejas. Una sola persona puede reportar molestias en múltiples zonas.</span>
                                                    </CardDescription>
                                                </CardHeader>
                                                <CardContent>
                                                    <div style={{width: '100%', height: 350}}>
                                                        <ResponsiveContainer>
                                                            <PieChart>
                                                                <Pie
                                                                    data={globalStats.topComplaintsChartData}
                                                                    cx="50%"
                                                                    cy="50%"
                                                                    labelLine={false}
                                                                    outerRadius={120}
                                                                    innerRadius={70}
                                                                    fill="#8884d8"
                                                                    dataKey="value"
                                                                    label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                                                                        const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                                                        const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
                                                                        const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);
                                                                      
                                                                        return (
                                                                          <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
                                                                            {`${(percent * 100).toFixed(0)}%`}
                                                                          </text>
                                                                        );
                                                                      }}
                                                                >
                                                                    {globalStats.topComplaintsChartData.map((entry, index) => (
                                                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                                    ))}
                                                                </Pie>
                                                                <Tooltip content={<ComplaintTooltip />} />
                                                                <Legend wrapperStyle={{fontSize: '0.8rem'}}/>
                                                            </PieChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                    <div className="mt-4">
                                                        <Table>
                                                            <TableHeader>
                                                                <TableRow>
                                                                    <TableHead>Zona Corporal</TableHead>
                                                                    <TableHead className="text-right">Nº de Molestias</TableHead>
                                                                </TableRow>
                                                            </TableHeader>
                                                            <TableBody>
                                                                {globalStats.topComplaintsChartData.map(item => (
                                                                    <TableRow key={item.name}>
                                                                        <TableCell>{item.name}</TableCell>
                                                                        <TableCell className="text-right">{item.value}</TableCell>
                                                                    </TableRow>
                                                                ))}
                                                            </TableBody>
                                                        </Table>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </div>
                                    </AccordionContent>
                                </Card>
                            </AccordionItem>
                        )}
                        
                        {globalStats && (
                             <AccordionItem value="complaints-by-area" className="border-none pdf-section">
                                <Card className="print-card">
                                    <AccordionTrigger className="p-6 text-xl font-semibold no-print">
                                        <div className="text-left flex items-start gap-3">
                                            <Building className="h-6 w-6 mt-1 text-primary"/>
                                            <div>
                                                <CardTitle>Molestias Reportadas por Área de Trabajo</CardTitle>
                                                <CardDescription className="mt-2">Distribución del total de molestias reportadas en las diferentes áreas de trabajo.</CardDescription>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-6 pt-0">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                                            <div>
                                                <div style={{width: '100%', height: 350}}>
                                                    <ResponsiveContainer>
                                                        <BarChart data={globalStats.complaintsByAreaChartData} layout="vertical" margin={{ left: 100, right: 30 }}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis type="number" />
                                                            <YAxis type="category" dataKey="name" width={80} />
                                                            <Tooltip formatter={(value) => [`${value} molestias`, 'Total']} />
                                                            <Bar dataKey="value" fill="hsl(var(--primary))" background={{ fill: '#eee' }} onClick={handleBarClick} className="cursor-pointer">
                                                                {globalStats.complaintsByAreaChartData.map((entry, index) => (
                                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                                ))}
                                                            </Bar>
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </div>
                                                <ColorLegend data={globalStats.complaintsByAreaChartData} colors={COLORS} />
                                            </div>
                                            <div className="mt-4 md:mt-0">
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead>Área de Trabajo</TableHead>
                                                            <TableHead className="text-right">Nº de Molestias</TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {globalStats.complaintsByAreaChartData.map(item => (
                                                            <TableRow key={item.name}>
                                                                <TableCell>{item.name}</TableCell>
                                                                <TableCell className="text-right">{item.value}</TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </Card>
                            </AccordionItem>
                        )}
                        
                         {globalStats?.survey1Breakdown && (
                             <AccordionItem value="survey1-breakdown" className="border-none pdf-section">
                                <Card className="print-card">
                                    <AccordionTrigger className="p-6 text-xl font-semibold no-print">
                                        <div className="text-left flex items-start gap-3">
                                            <HeartPulse className="h-6 w-6 mt-1 text-primary"/>
                                            <div>
                                                <CardTitle>Análisis Detallado: Encuesta de Molestias Musculoesqueléticas</CardTitle>
                                                <CardDescription className="mt-2">Desglose de respuestas "Sí" para cada pregunta por zona corporal.</CardDescription>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-6 pt-0">
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead className="min-w-[150px] font-semibold sticky left-0 bg-background z-10">Zona Corporal</TableHead>
                                                        {preguntasPorZona.map(pregunta => (
                                                            <TableHead key={pregunta.key} className="min-w-[150px] text-center">{pregunta.text}</TableHead>
                                                        ))}
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {globalStats.survey1Breakdown.map(item => (
                                                        <TableRow key={item.zonaName}>
                                                            <TableCell className="font-medium sticky left-0 bg-background z-10">{item.zonaName}</TableCell>
                                                            {item.questions.map(q => (
                                                                <TableCell key={q.questionKey} className="text-center">
                                                                    {q.yesCount > 0 ? (
                                                                         <Badge variant="destructive">{q.yesCount} {q.yesCount === 1 ? 'Sí' : 'Sí'}</Badge>
                                                                    ) : (
                                                                        <Badge variant="secondary">0 Sí</Badge>
                                                                    )}
                                                                </TableCell>
                                                            ))}
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </AccordionContent>
                                </Card>
                            </AccordionItem>
                        )}

                        {globalStats?.survey2Breakdown && (
                             <AccordionItem value="survey2-breakdown" className="border-none pdf-section">
                                <Card className="print-card">
                                    <AccordionTrigger className="p-6 text-xl font-semibold no-print">
                                        <div className="text-left flex items-start gap-3">
                                            <ListChecks className="h-6 w-6 mt-1 text-primary"/>
                                            <div>
                                                <CardTitle>Análisis Detallado: Encuesta de Bipedestación</CardTitle>
                                                <CardDescription className="mt-2">Desglose de las respuestas para cada pregunta. Haz clic en una barra para ver la lista de empleados.</CardDescription>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-6 pt-0">
                                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                            {globalStats.survey2Breakdown.map(item => (
                                                <Card key={item.question}>
                                                    <CardHeader className="pb-2">
                                                        <CardTitle className="text-base">{item.question}</CardTitle>
                                                    </CardHeader>
                                                    <CardContent>
                                                        <div style={{width: '100%', height: 150}}>
                                                            <ResponsiveContainer>
                                                                <BarChart data={item.chartData} layout="vertical" margin={{ left: 50, right: 20 }}>
                                                                    <CartesianGrid strokeDasharray="2 2" />
                                                                    <XAxis type="number" allowDecimals={false} />
                                                                    <YAxis type="category" dataKey="name" width={50} style={{ fontSize: '0.8rem'}} />
                                                                    <Tooltip formatter={(value) => [value, 'Total']} />
                                                                    <Bar dataKey="total" fill="hsl(var(--primary))" background={{ fill: 'hsl(var(--muted))' }} onClick={(data) => handleBipedChartClick(data, item.questionKey, item.question)} className="cursor-pointer" />
                                                                </BarChart>
                                                            </ResponsiveContainer>
                                                        </div>
                                                        <Table className="mt-2">
                                                          <TableHeader>
                                                            <TableRow>
                                                              <TableHead className="h-8">Opción</TableHead>
                                                              <TableHead className="text-right h-8">Total</TableHead>
                                                            </TableRow>
                                                          </TableHeader>
                                                          <TableBody>
                                                            {item.chartData.map(data => (
                                                              <TableRow key={data.name} className="h-8 hover:bg-muted/50 cursor-pointer" onClick={() => handleBipedChartClick(data, item.questionKey, item.question)}>
                                                                <TableCell className="py-1">{data.name}</TableCell>
                                                                <TableCell className="text-right py-1">{data.total}</TableCell>
                                                              </TableRow>
                                                            ))}
                                                          </TableBody>
                                                        </Table>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    </AccordionContent>
                                </Card>
                            </AccordionItem>
                        )}


                        {seniorityAnalysis && (
                             <AccordionItem value="seniority-analysis" className="border-none pdf-section">
                                <Card className="print-card">
                                    <AccordionTrigger className="p-6 text-xl font-semibold no-print">
                                        <div className="text-left flex items-start gap-3">
                                            <Clock className="h-6 w-6 mt-1 text-primary"/>
                                            <div>
                                                <CardTitle>Análisis por Antigüedad en la Empresa</CardTitle>
                                                <CardDescription className="mt-2">Comparación de molestias y riesgo por bipedestación según la antigüedad del empleado.</CardDescription>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-6 pt-0 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                                        <div className="space-y-4">
                                            <h3 className="font-semibold text-center">Total de Molestias por Antigüedad</h3>
                                            <div style={{width: '100%', height: 350}}>
                                                <ResponsiveContainer>
                                                    <BarChart data={seniorityAnalysis.chartData} margin={{ left: -10, right: 20, top: 5, bottom: 20 }}>
                                                        <CartesianGrid strokeDasharray="3 3" />
                                                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={60} />
                                                        <YAxis />
                                                        <Tooltip formatter={(value) => [value, 'Total Molestias']} />
                                                        <Bar dataKey="totalComplaints" name="Total Molestias" fill="hsl(var(--primary))" background={{ fill: '#eee' }}>
                                                            {seniorityAnalysis.chartData.map((entry, index) => (
                                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                            ))}
                                                        </Bar>
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                            <Table>
                                                <TableHeader><TableRow><TableHead>Rango Antigüedad</TableHead><TableHead>Nº Empleados</TableHead><TableHead className="text-right">Total Molestias</TableHead></TableRow></TableHeader>
                                                <TableBody>
                                                    {seniorityAnalysis.chartData.map(item => (
                                                        <TableRow key={item.name}>
                                                            <TableCell>{item.name}</TableCell>
                                                            <TableCell>{item.employeeCount}</TableCell>
                                                            <TableCell className="text-right">{item.totalComplaints}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                        <div className="space-y-4">
                                            <h3 className="font-semibold text-center">Puntaje Promedio Bipedestación por Antigüedad</h3>
                                            <div style={{width: '100%', height: 350}}>
                                                <ResponsiveContainer>
                                                    <BarChart data={seniorityAnalysis.chartData} margin={{ left: -10, right: 20, top: 5, bottom: 20 }}>
                                                        <CartesianGrid strokeDasharray="3 3" />
                                                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={60} />
                                                        <YAxis domain={[0, 'dataMax + 2']} />
                                                        <Tooltip formatter={(value) => [value, 'Puntaje Promedio']} />
                                                        <Bar dataKey="avgBipedScore" name="Puntaje Promedio" fill="hsl(var(--secondary))" background={{ fill: '#eee' }}>
                                                            {seniorityAnalysis.chartData.map((entry, index) => (
                                                                <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                                                            ))}
                                                        </Bar>
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                            <Table>
                                                <TableHeader><TableRow><TableHead>Rango Antigüedad</TableHead><TableHead>Nº Empleados</TableHead><TableHead className="text-right">Puntaje Promedio</TableHead></TableRow></TableHeader>
                                                <TableBody>
                                                    {seniorityAnalysis.chartData.map(item => (
                                                        <TableRow key={item.name}>
                                                            <TableCell>{item.name}</TableCell>
                                                            <TableCell>{item.employeeCount}</TableCell>
                                                            <TableCell className="text-right">{item.avgBipedScore}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </AccordionContent>
                                </Card>
                            </AccordionItem>
                        )}
                        
                        <AccordionItem value="treemap-area" className="border-none pdf-section">
                            <Card className="print-card">
                                <AccordionTrigger className="p-6 text-xl font-semibold no-print">
                                    <div className="text-left">
                                        <CardTitle>Análisis Global por Área y Puesto de Trabajo</CardTitle>
                                        <CardDescription className="mt-2">Visualización jerárquica de los encuestados. Los bloques grandes son las áreas y los pequeños dentro son los puestos. Pase el cursor sobre un bloque para ver el detalle de género.</CardDescription>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-6 pt-0">
                                    <div style={{ width: '100%', height: 500 }}>
                                        <ResponsiveContainer>
                                            <Treemap
                                                data={treemapDataByArea}
                                                dataKey="size"
                                                ratio={4 / 3}
                                                stroke="#fff"
                                                fill="#8884d8"
                                                content={<CustomizedContent colors={COLORS} />}
                                            >
                                                <Tooltip content={<CustomTooltip />} />
                                            </Treemap>
                                        </ResponsiveContainer>
                                    </div>
                                    <ColorLegend data={treemapDataByArea} colors={COLORS} />
                                </AccordionContent>
                            </Card>
                        </AccordionItem>

                        <AccordionItem value="treemap-age" className="border-none pdf-section">
                            <Card className="print-card">
                                <AccordionTrigger className="p-6 text-xl font-semibold no-print">
                                    <div className="text-left">
                                        <CardTitle>Análisis Global por Edad y Puesto de Trabajo</CardTitle>
                                        <CardDescription className="mt-2">Visualización jerárquica de los encuestados. Los bloques grandes son los rangos de edad y los pequeños dentro son los puestos.</CardDescription>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-6 pt-0">
                                    <div style={{ width: '100%', height: 500 }}>
                                        <ResponsiveContainer>
                                            <Treemap
                                                data={treemapDataByAge}
                                                dataKey="size"
                                                ratio={4 / 3}
                                                stroke="#fff"
                                                fill="#82ca9d"
                                                content={<CustomizedContent colors={COLORS.slice(2).concat(COLORS.slice(0,2))} />}
                                            >
                                                <Tooltip content={<CustomTooltip />} />
                                            </Treemap>
                                        </ResponsiveContainer>
                                    </div>
                                    <ColorLegend data={treemapDataByAge} colors={COLORS.slice(2).concat(COLORS.slice(0,2))} />
                                </AccordionContent>
                            </Card>
                        </AccordionItem>
                    </Accordion>
                </div>

                <div className={cn('descriptive-content', activeTab !== 'descriptive' && 'sr-only')}>
                    <Card className="print-card">
                        <CardHeader>
                            <CardTitle>Análisis Descriptivo por Área y Puesto</CardTitle>
                            <CardDescription>Resumen numérico de los datos recopilados, agrupados para facilitar el análisis y la exportación.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Accordion 
                                type="multiple" 
                                className="w-full"
                                value={openAccordionItems}
                                onValueChange={setOpenAccordionItems}
                            >
                                {Object.entries(descriptiveAnalysis).map(([area, puestos]) => {
                                    const totalEncuestasArea = Object.values(puestos).reduce((acc, puesto) => acc + puesto.total, 0);
                                    return (
                                        <AccordionItem key={area} value={area} className="pdf-section">
                                            <AccordionTrigger className="text-xl font-semibold">
                                                <div className="flex items-center gap-4">
                                                    {area}
                                                    <Badge variant="secondary">{totalEncuestasArea} encuestas</Badge>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent>
                                                <div className="overflow-x-auto">
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>Puesto de Trabajo</TableHead>
                                                                <TableHead>Total</TableHead>
                                                                <TableHead>Género (H/M)</TableHead>
                                                                <TableHead>Edad Promedio</TableHead>
                                                                <TableHead>Riesgo (Bipedestación)</TableHead>
                                                                <TableHead>Principales Molestias</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                        {Object.entries(puestos).map(([puesto, data]) => (
                                                                <TableRow key={puesto}>
                                                                    <TableCell className="font-medium">{puesto}</TableCell>
                                                                    <TableCell>{data.total}</TableCell>
                                                                    <TableCell>{data.gender.masculino} / {data.gender.femenino}</TableCell>
                                                                    <TableCell>{data.avgAge} años</TableCell>
                                                                    <TableCell>{getRiskCategory(data.avgBipedRisk)} ({data.avgBipedRisk})</TableCell>
                                                                    <TableCell>
                                                                        <ul className="list-disc pl-4">
                                                                            {data.topComplaints.length > 0 ? data.topComplaints.map(c => (
                                                                                <li key={c.name}>{c.name} ({c.count})</li>
                                                                            )) : <li>Ninguna reportada</li>}
                                                                        </ul>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    );
                                })}
                            </Accordion>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

// Componente personalizado para renderizar el contenido del Treemap con etiquetas
const CustomizedContent = (props: any) => {
  const { root, depth, x, y, width, height, index, colors, name } = props;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: depth === 1 ? colors[index % colors.length] : 'rgba(0,0,0,0.3)',
          stroke: '#fff',
          strokeWidth: 2 / (depth + 1e-10),
          strokeOpacity: 1 / (depth + 1e-10),
        }}
      />
      {depth === 2 && width > 50 && height > 25 ? (
        <text x={x + width / 2} y={y + height / 2 + 7} textAnchor="middle" fill="#fff" fontSize={14} className="font-semibold">
          {name}
        </text>
      ) : null}
       {depth === 1 && width > 80 && height > 50 ? (
        <text x={x + 6} y={y + 20} fill="#fff" fontSize={18} fillOpacity={0.9} className="font-bold tracking-wide">
          {name} ({root.men + root.women + root.other})
        </text>
      ) : null}
    </g>
  );
};
