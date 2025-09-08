
'use client';

import React, { useState, useEffect } from 'react';
import { firebaseManager, AppUser, Company, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { AnalysisDashboard } from '@/components/analysis-dashboard';
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';


export default function AnalysisPage() {
    const [user, setUser] = useState<AppUser | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
    const [records, setRecords] = useState<FormValues[]>([]);
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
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
    
    const handleExportToPdf = async () => {
        const analysisContent = document.getElementById('analysis-dashboard-content');
        if (!analysisContent) {
            toast({ title: 'Error', description: 'No se pudo encontrar el contenido para exportar.', variant: 'destructive' });
            return;
        }

        setExporting(true);
        toast({ title: 'Exportando a PDF...', description: 'Por favor, espera un momento. Esto puede tardar.' });
        
        try {
            const { default: jsPDF } = await import('jspdf');
            const { default: html2canvas } = await import('html2canvas');

            const canvas = await html2canvas(analysisContent, { 
                scale: 2, // Aumenta la resolución de la captura
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff'
            });
            const imgData = canvas.toDataURL('image/png');
            
            const pdf = new jsPDF({
                orientation: 'landscape',
                unit: 'px',
                format: [canvas.width, canvas.height]
            });
            
            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
            pdf.save('Analisis-WorkSight-Health.pdf');
            
            toast({ title: 'Éxito', description: 'El análisis se ha descargado como PDF.' });

        } catch (error) {
            console.error('Error exporting to PDF:', error);
            toast({ title: 'Error', description: 'No se pudo generar el archivo PDF.', variant: 'destructive' });
        } finally {
            setExporting(false);
        }
    };


    if (!user || (user.role !== 'admin' && user.role !== 'doctor')) {
        return <p>No tienes permiso para ver esta página.</p>
    }

    return (
        <div className="space-y-8">
            <Card className="print-card">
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
                        <div id="analysis-dashboard-content" className="printable-content">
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
                    <Button onClick={handleExportToPdf} disabled={exporting}>
                        <FileDown className="mr-2 h-4 w-4" />
                        {exporting ? 'Generando PDF...' : 'Descargar Análisis en PDF'}
                    </Button>
                </div>
            )}
        </div>
    );
}
