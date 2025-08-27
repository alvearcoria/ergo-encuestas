
'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { firebaseManager, AppUser } from "@/lib/firebase-manager";
import { FileText } from "lucide-react";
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
                <CardContent>
                    <p className="mb-6">Desde aquí puedes acceder a las funcionalidades principales de Sentinel.</p>
                    <Link href="/survey" passHref>
                        <Button>
                            <FileText className="mr-2"/> Ir a Encuestas
                        </Button>
                    </Link>
                </CardContent>
            </Card>
        </div>
    );
}
