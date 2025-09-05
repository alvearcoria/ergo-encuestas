
'use client';
import { useMemo } from "react";
import { FormValues, Company } from "@/lib/firebase-manager";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { ResponsiveContainer, Treemap, Tooltip, TooltipProps } from 'recharts';
import { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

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

const COLORS = ['#8889DD', '#9597E4', '#8DC77B', '#A5D297', '#E2CF45', '#F8C12D'];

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


const processDataForTreemap = (records: FormValues[], groupBy: 'area' | 'age'): TreemapNode[] => {
    const getGroupKey = (record: FormValues): string => {
        if (groupBy === 'age') {
            const age = record.subject.edad;
            if (age <= 25) return '18-25 años';
            if (age <= 35) return '26-35 años';
            if (age <= 45) return '36-45 años';
            return '46+ años';
        }
        return record.context.area; // groupBy 'area'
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


export function AnalysisDashboard({ records }: AnalysisDashboardProps) {
    const treemapDataByArea = useMemo(() => processDataForTreemap(records, 'area'), [records]);
    const treemapDataByAge = useMemo(() => processDataForTreemap(records, 'age'), [records]);

    if (!records || records.length === 0) {
        return (
            <Card>
                <CardHeader><CardTitle>Sin Datos para Analizar</CardTitle></CardHeader>
                <CardContent><p className="text-muted-foreground">No hay registros en esta empresa para generar un análisis.</p></CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Análisis Global por Área y Puesto de Trabajo</CardTitle>
                    <CardDescription>
                        Visualización jerárquica de los encuestados. Los bloques grandes son las áreas y los pequeños dentro son los puestos.
                        Pase el cursor sobre un bloque para ver el detalle de género.
                    </CardDescription>
                </CardHeader>
                <CardContent style={{ width: '100%', height: 500 }}>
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
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Análisis Global por Edad y Puesto de Trabajo</CardTitle>
                    <CardDescription>
                        Visualización jerárquica de los encuestados. Los bloques grandes son los rangos de edad y los pequeños dentro son los puestos.
                    </CardDescription>
                </CardHeader>
                <CardContent style={{ width: '100%', height: 500 }}>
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
                </CardContent>
            </Card>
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
          fill: depth === 1 ? colors[index % colors.length] : 'rgba(255,255,255,0)',
          stroke: '#fff',
          strokeWidth: 2 / (depth + 1e-10),
          strokeOpacity: 1 / (depth + 1e-10),
        }}
      />
      {depth === 2 && width > 50 && height > 25 ? (
        <text x={x + width / 2} y={y + height / 2 + 7} textAnchor="middle" fill="#fff" fontSize={14}>
          {name}
        </text>
      ) : null}
       {depth === 1 && width > 80 && height > 50 ? (
        <text x={x + 4} y={y + 18} fill="#fff" fontSize={16} fillOpacity={0.9}>
          {name} ({root.men + root.women + root.other})
        </text>
      ) : null}
    </g>
  );
};
