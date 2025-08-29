
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { firebaseManager, AppUser } from "@/lib/firebase-manager";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, AreaChart, FileDown, Building, Users, Database, BarChartHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";


export default function DashboardPage() {
    const [user, setUser] = useState<AppUser | null>(null);
    const [seeding, setSeeding] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribe = firebaseManager.onAuthStateChanged(setUser);
        return () => unsubscribe();
    }, []);

    const handleSeed = async () => {
        setSeeding(true);
        toast({ title: "Generando datos...", description: "Por favor, espera un momento." });
        try {
            await firebaseManager.seedDatabase();
            toast({ title: "Éxito", description: "La base de datos ha sido poblada con ejemplos." });
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } finally {
            setSeeding(false);
        }
    };

    if (!user) {
        return <div className="flex justify-center items-center">Cargando...</div>;
    }

    const QuickAccessCards = [
        { href: '/dashboard/survey', title: 'Nueva Encuesta', description: 'Crear un nuevo registro de salud laboral.', icon: FileText, roles: ['admin', 'capturista', 'doctor'] },
        { href: '/dashboard/records', title: 'Ver Registros', description: 'Consulta y gestiona las encuestas guardadas.', icon: AreaChart, roles: ['admin', 'doctor', 'capturista'] },
        { href: '/dashboard/analysis', title: 'Análisis de Datos', description: 'Visualiza gráficos y métricas de las encuestas.', icon: BarChartHorizontal, roles: ['admin', 'doctor'] },
        { href: '/dashboard/export', title: 'Exportar Datos', description: 'Genera reportes en Excel con datos y análisis.', icon: FileDown, roles: ['admin', 'doctor'] },
        { href: '/dashboard/companies', title: 'Gestionar Empresas', description: 'Añade o elimina empresas del sistema.', icon: Building, roles: ['admin', 'doctor'] },
        { href: '/dashboard/admin/users', title: 'Gestionar Usuarios', description: 'Crea nuevas cuentas y asigna roles.', icon: Users, roles: ['admin'] },
    ];

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>¡Bienvenido a amc selmedica!</CardTitle>
                    <CardDescription>
                        Plataforma de Análisis de Salud Laboral. Has iniciado sesión como rol <span className="font-semibold text-primary">{user.role}</span>.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground">Utiliza la navegación a la izquierda para acceder a las diferentes secciones de la aplicación o usa los accesos directos a continuación.</p>
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {QuickAccessCards.filter(card => card.roles.includes(user.role)).map(card => (
                            <Link href={card.href} passHref key={card.title}>
                               <Card className="hover:bg-muted/50 transition-colors h-full">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><card.icon /> {card.title}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground">{card.description}</p>
                                    </CardContent>
                               </Card>
                            </Link>
                        ))}
                    </div>
                     {user.role === 'admin' && (
                        <div className="pt-6 border-t hidden">
                            <h3 className="text-lg font-medium mb-2">Acciones de Administrador</h3>
                            <Button onClick={handleSeed} disabled={seeding}>
                                <Database className="mr-2 h-4 w-4" />
                                {seeding ? 'Poblando...' : 'Poblar Base de Datos con Ejemplos'}
                            </Button>
                            <p className="text-sm text-muted-foreground mt-2">
                                Esta acción creará empresas y registros de encuestas de ejemplo. Usar solo para desarrollo.
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
