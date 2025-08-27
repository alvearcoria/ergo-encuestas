
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { firebaseManager, AppUser } from "@/lib/firebase-manager";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { FileText, AreaChart, FileDown, Building, Users } from "lucide-react";


export default function DashboardPage() {
    const [user, setUser] = useState<AppUser | null>(null);

    useEffect(() => {
        const unsubscribe = firebaseManager.onAuthStateChanged(setUser);
        return () => unsubscribe();
    }, []);

    if (!user) {
        return <div className="flex justify-center items-center">Cargando...</div>;
    }

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>¡Bienvenido a Sentinel, {user.email}!</CardTitle>
                    <CardDescription>
                        Plataforma de Análisis de Salud Laboral. Has iniciado sesión como {user.role}.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground">Utiliza la navegación a la izquierda para acceder a las diferentes secciones de la aplicación.</p>
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <Link href="/dashboard/survey" passHref>
                           <Card className="hover:bg-muted/50 transition-colors">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><FileText /> Nueva Encuesta</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">Rellena un nuevo formulario de salud para un asociado.</p>
                                </CardContent>
                           </Card>
                        </Link>
                         <Link href="/dashboard/records" passHref>
                           <Card className="hover:bg-muted/50 transition-colors">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><AreaChart /> Ver Registros</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">Consulta y gestiona las encuestas guardadas.</p>
                                </CardContent>
                           </Card>
                        </Link>
                         <Link href="/dashboard/export" passHref>
                           <Card className="hover:bg-muted/50 transition-colors">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><FileDown /> Exportar Datos</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">Genera reportes en Excel con datos y análisis.</p>
                                </CardContent>
                           </Card>
                        </Link>
                        {user.role === 'admin' && (
                            <>
                                <Link href="/dashboard/admin/companies" passHref>
                                    <Card className="hover:bg-muted/50 transition-colors">
                                        <CardHeader>
                                            <CardTitle className="flex items-center gap-2"><Building /> Gestionar Empresas</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="text-sm text-muted-foreground">Añade o elimina empresas del sistema.</p>
                                        </CardContent>
                                   </Card>
                                </Link>
                                <Link href="/dashboard/admin/users" passHref>
                                    <Card className="hover:bg-muted/50 transition-colors">
                                        <CardHeader>
                                            <CardTitle className="flex items-center gap-2"><Users /> Gestionar Usuarios</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="text-sm text-muted-foreground">Crea nuevas cuentas para los capturistas.</p>
                                        </CardContent>
                                   </Card>
                                </Link>
                            </>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
