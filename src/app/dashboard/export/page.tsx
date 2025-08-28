
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { firebaseManager, AppUser, Company, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ExcelExporter } from '@/components/excel-exporter';

export default function ExportPage() {
    const [user, setUser] = useState<AppUser | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
    const [records, setRecords] = useState<FormValues[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
            setUser(appUser);
            if(appUser?.role === 'capturista' && appUser.companyIds?.length === 1) {
                setSelectedCompanyId(appUser.companyIds[0]);
            }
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
    
    const handleExportAll = useCallback(async (): Promise<{ [key: string]: FormValues[] }> => {
        const allSurveys = await firebaseManager.getAllSurveys();
        const recordsByCompany: { [key: string]: FormValues[] } = allSurveys.reduce((acc, record) => {
            const company = record.empresa || 'Sin Empresa';
            if (!acc[company]) {
                acc[company] = [];
            }
            acc[company].push(record);
            return acc;
        }, {} as { [key: string]: FormValues[] });
        return recordsByCompany;
    }, []);

    const selectedCompanyName = companies.find(c => c.id === selectedCompanyId)?.name || '';

    if (!user || (user.role !== 'admin' && user.role !== 'doctor')) {
        return <p>No tienes permiso para ver esta página.</p>
    }

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Exportar Datos a Excel</CardTitle>
                    <CardDescription>Genera reportes de datos y análisis en formato .xlsx.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {(user?.role === 'admin' || user.role === 'doctor' || (user?.role === 'capturista' && user.companyIds.length > 1)) && (
                        <div className="max-w-xs space-y-2">
                            <Label htmlFor="empresa-select">Selecciona una empresa para exportar</Label>
                            <Select onValueChange={setSelectedCompanyId} value={selectedCompanyId}>
                                <SelectTrigger id="empresa-select">
                                    <SelectValue placeholder="Seleccionar empresa..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    {loading ? (
                        <p>Cargando datos para exportar...</p>
                    ) : (
                        user && <ExcelExporter 
                            records={records} 
                            companyName={selectedCompanyName}
                            user={user}
                            onExportAll={handleExportAll}
                        />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
