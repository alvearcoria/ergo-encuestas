
'use client';

import React, { useState, useEffect } from 'react';
import { firebaseManager, AppUser, Company, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { AnalysisDashboard } from '@/components/analysis-dashboard';
import { Button } from '@/components/ui/button';
import { ImageDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';


export default function AnalysisPage() {
    const [user, setUser] = useState<AppUser | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
    const [records, setRecords] = useState<FormValues[]>([]);
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
            setUser(appUser);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (!user) return;
        const unsubscribe = firebaseManager.onCompanies(setCompanies, user);
        return () => unsubscribe();
    }, [user]);

    useEffect(() => {
        setLoading(true);
        if (!selectedCompanyId) {
            setRecords([]);
            setLoading(false);
            return;
        };
        const unsubscribe = firebaseManager.onSurveys(selectedCompanyId, (newRecords) => {
            setRecords(newRecords);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [selectedCompanyId]);
    
    const handleExportAsImage = async () => {
        toast({ title: 'Generando imagen...', description: 'Esto puede tardar un momento. La descarga comenzará pronto.' });

        try {
            const html2canvas = (await import('html2canvas')).default;
            const element = document.getElementById('analysis-dashboard-content');
            if (!element) {
                toast({ title: 'Error', description: 'No se pudo encontrar el contenido para exportar.', variant: 'destructive' });
                return;
            }

            const canvas = await html2canvas(element, {
                scale: 2, // Aumenta la resolución de la imagen
                useCORS: true, // Permite cargar imágenes de otros dominios si las hubiera
                backgroundColor: window.getComputedStyle(document.body).backgroundColor,
            });

            const image = canvas.toDataURL('image/png', 1.0);
            
            // Crear un enlace para descargar la imagen
            const link = document.createElement('a');
            link.href = image;
            link.download = 'Analisis-AMC.png';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            toast({ title: '¡Éxito!', description: 'La imagen del análisis se ha descargado.' });

        } catch (error) {
            console.error("Error al exportar como imagen:", error);
            toast({ title: 'Error de Exportación', description: 'No se pudo generar la imagen.', variant: 'destructive' });
        }
    };


    if (!user || (user.role !== 'admin' && user.role !== 'doctor')) {
        return <p>No tienes permiso para ver esta página.</p>
    }

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Análisis de Datos</CardTitle>
                    <CardDescription>Visualiza métricas y gráficos basados en los registros de las encuestas.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="max-w-xs space-y-2 no-print">
                        <Label htmlFor="empresa-select">Selecciona una empresa para analizar</Label>
                        <Select onValueChange={setSelectedCompanyId} value={selectedCompanyId}>
                            <SelectTrigger id="empresa-select">
                                <SelectValue placeholder="Seleccionar empresa..." />
                            </SelectTrigger>
                            <SelectContent>
                                {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    {loading ? (
                        <p>Cargando datos para el análisis...</p>
                    ) : selectedCompanyId ? (
                        <div id="analysis-dashboard-content">
                           <AnalysisDashboard records={records} />
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <p className="text-muted-foreground">Por favor, selecciona una empresa para ver el análisis de datos.</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {selectedCompanyId && (
                 <div className="flex justify-center mt-8 no-print">
                    <Button onClick={handleExportAsImage}>
                        <ImageDown className="mr-2 h-4 w-4" />
                        Exportar como Imagen
                    </Button>
                </div>
            )}
        </div>
    );
}
