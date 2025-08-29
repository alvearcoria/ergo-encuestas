
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { firebaseManager, AppUser, Company, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { RecordsTable } from '@/components/records-table';
import { Button } from '@/components/ui/button';

const NoPermissionPage = () => {
    const router = useRouter();
    return (
        <Card>
            <CardHeader>
                <CardTitle>Acceso Denegado</CardTitle>
                <CardDescription>No tienes los permisos necesarios para ver esta página.</CardDescription>
            </CardHeader>
            <CardContent>
                <p>Tu rol actual no permite visualizar registros. Por favor, contacta a un administrador si crees que esto es un error.</p>
                <Button onClick={() => router.push('/dashboard')} className="mt-4">
                    Volver al Inicio
                </Button>
            </CardContent>
        </Card>
    );
}

export default function RecordsPage() {
    const [user, setUser] = useState<AppUser | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
    const [records, setRecords] = useState<FormValues[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
            setUser(appUser);
            if(appUser?.role === 'capturista' && appUser.companyIds?.length === 1) {
                setSelectedCompanyId(appUser.companyIds[0]);
            } else {
                setLoading(false);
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

    if (!user || !['admin', 'doctor', 'capturista'].includes(user.role)) {
        return <NoPermissionPage />
    }

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Registros de Encuestas Guardadas</CardTitle>
                    <CardDescription>Consulta, edita o desactiva los registros de las encuestas realizadas.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {(user?.role === 'admin' || user.role === 'doctor' || (user?.role === 'capturista' && (user.companyIds || []).length > 1)) && (
                        <div className="max-w-xs space-y-2">
                            <Label htmlFor="empresa-select">Selecciona una empresa para ver sus registros</Label>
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
                    
                    {!selectedCompanyId && user?.role === 'capturista' && (user.companyIds || []).length > 0 && (
                         <div className="text-center py-8">
                            <p className="text-muted-foreground">Por favor, selecciona una empresa para ver los registros.</p>
                        </div>
                    )}

                    {loading ? (
                        <p>Cargando registros...</p>
                    ) : (
                       selectedCompanyId && <RecordsTable records={records} user={user} />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
