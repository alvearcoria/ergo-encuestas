
'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { firebaseManager, AppUser } from "@/lib/firebase-manager";
import { FileText, Building, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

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
                    <CardTitle>¡Bienvenido, {user.email}!</CardTitle>
                    <CardDescription>Has iniciado sesión como {user.role}.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row gap-4">
                    <p className="mb-6 col-span-full">Desde aquí puedes acceder a las funcionalidades principales de Sentinel.</p>
                    <div className="flex flex-wrap gap-4">
                        <Link href="/survey" passHref>
                            <Button>
                                <FileText className="mr-2"/> Ir a Encuestas
                            </Button>
                        </Link>
                        {user.role === 'admin' && (
                            <>
                                <Link href="/dashboard/admin/companies" passHref>
                                    <Button variant="outline">
                                        <Building className="mr-2"/> Gestionar Empresas
                                    </Button>
                                </Link>
                                <Link href="/dashboard/admin/users" passHref>
                                    <Button variant="outline">
                                        <Users className="mr-2"/> Gestionar Usuarios
                                    </Button>
                                </Link>
                            </>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
