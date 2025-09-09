
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { firebaseManager, AppUser, Company, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { RecordsTable, getMskScore, getBipedScore } from '@/components/records-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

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
    const [textFilter, setTextFilter] = useState('');
    const [mskScoreFilter, setMskScoreFilter] = useState('');
    const [bipedScoreFilter, setBipedScoreFilter] = useState('');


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

    const filteredRecords = useMemo(() => {
        const minMskScore = parseInt(mskScoreFilter, 10) || 0;
        const minBipedScore = parseInt(bipedScoreFilter, 10) || 0;

        return records.filter(record => {
            const searchTerm = textFilter.toLowerCase();
            const { asociado, puesto } = record.subject;
            
            const textMatch = !textFilter || (
                asociado.toLowerCase().includes(searchTerm) ||
                puesto.toLowerCase().includes(searchTerm)
            );

            const mskScoreMatch = !mskScoreFilter || getMskScore(record) >= minMskScore;
            const bipedScoreMatch = !bipedScoreFilter || getBipedScore(record) >= minBipedScore;

            return textMatch && mskScoreMatch && bipedScoreMatch;
        });
    }, [records, textFilter, mskScoreFilter, bipedScoreFilter]);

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
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        {(user?.role === 'admin' || user.role === 'doctor' || (user?.role === 'capturista' && (user.companyIds || []).length > 1)) && (
                            <div className="lg:col-span-2 space-y-2">
                                <Label htmlFor="empresa-select">Selecciona una empresa</Label>
                                <Select onValueChange={setSelectedCompanyId} value={selectedCompanyId}>
                                    <SelectTrigger id="empresa-select">
                                        <SelectValue placeholder="Ver registros de..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {companies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        {selectedCompanyId && (
                           <>
                               <div className="relative">
                                 <Label htmlFor="search-filter">Buscar por asociado o puesto</Label>
                                 <Search className="absolute left-2.5 top-10 h-4 w-4 text-muted-foreground" />
                                 <Input 
                                    id="search-filter"
                                    placeholder="Escribe para filtrar..."
                                    className="pl-8"
                                    value={textFilter}
                                    onChange={(e) => setTextFilter(e.target.value)}
                                 />
                               </div>
                               <div>
                                    <Label htmlFor="msk-score-filter">Puntos Enc. 1 (mín)</Label>
                                    <Input 
                                        id="msk-score-filter"
                                        type="number"
                                        placeholder="0"
                                        value={mskScoreFilter}
                                        onChange={(e) => setMskScoreFilter(e.target.value)}
                                    />
                               </div>
                               <div>
                                    <Label htmlFor="biped-score-filter">Puntos Enc. 2 (mín)</Label>
                                    <Input 
                                        id="biped-score-filter"
                                        type="number"
                                        placeholder="0"
                                        value={bipedScoreFilter}
                                        onChange={(e) => setBipedScoreFilter(e.target.value)}
                                    />
                               </div>
                           </>
                        )}
                    </div>
                    
                    {!selectedCompanyId && user?.role === 'capturista' && (user.companyIds || []).length > 1 && (
                         <div className="text-center py-8">
                            <p className="text-muted-foreground">Por favor, selecciona una empresa para ver los registros.</p>
                        </div>
                    )}
                     {!selectedCompanyId && (user.companyIds || []).length === 0 && (
                         <div className="text-center py-8">
                            <p className="text-muted-foreground">No tienes empresas asignadas. Contacta a un administrador.</p>
                        </div>
                    )}

                    {loading ? (
                        <p>Cargando registros...</p>
                    ) : (
                       selectedCompanyId && <RecordsTable records={filteredRecords} user={user} />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
