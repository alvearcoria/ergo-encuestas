
'use client';

import React, { useState, useEffect } from 'react';
import { firebaseManager, AppUser, Company, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { AnalysisDashboard } from '@/components/analysis-dashboard';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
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
    
    const handlePrint = () => {
        toast({ title: 'Preparando para imprimir...', description: 'Se abrirá el diálogo de impresión de su navegador.' });
        setTimeout(() => window.print(), 500);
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
                    <Button onClick={handlePrint}>
                        <Printer className="mr-2 h-4 w-4" />
                        Imprimir Análisis
                    </Button>
                </div>
            )}
        </div>
    );
}
