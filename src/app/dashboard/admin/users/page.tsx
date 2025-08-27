
'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { firebaseManager, Company, AppUser } from '@/lib/firebase-manager';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Users } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRouter } from 'next/navigation';

const userSchema = z.object({
  email: z.string().email("Correo electrónico inválido."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
  companyId: z.string().min(1, "Debe seleccionar una empresa."),
});

const UsersPage = () => {
    const [user, setUser] = useState<AppUser | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const { toast } = useToast();
    const router = useRouter();

    const form = useForm<z.infer<typeof userSchema>>({
        resolver: zodResolver(userSchema),
        defaultValues: { email: '', password: '', companyId: '' },
    });

    useEffect(() => {
        const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
            if (appUser && appUser.role === 'admin') {
                setUser(appUser);
            } else {
                router.push('/dashboard');
            }
        });
        return () => unsubscribe();
    }, [router]);

    useEffect(() => {
        if (!user) return;
        const unsubscribe = firebaseManager.onCompanies(setCompanies, user);
        return () => unsubscribe();
    }, [user]);

    const handleAddUser = async (data: z.infer<typeof userSchema>) => {
        const company = companies.find(c => c.id === data.companyId);
        if (!company) {
            toast({ title: "Error", description: "Empresa no encontrada.", variant: "destructive" });
            return;
        }

        try {
            await firebaseManager.createUser(data.email, data.password, 'capturista', company.id, company.name);
            toast({ title: "Usuario Creado", description: `Se ha creado el usuario ${data.email} para la empresa ${company.name}.` });
            form.reset();
        } catch (error: any) {
            console.error(error);
            const message = error.code === 'auth/email-already-in-use' 
                ? 'El correo electrónico ya está en uso.' 
                : 'No se pudo crear el usuario.';
            toast({ title: "Error", description: message, variant: "destructive" });
        }
    };

    if (!user) {
        return <div>Cargando...</div>;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Users />Añadir Nuevo Usuario Capturista</CardTitle>
                <CardDescription>Crea cuentas para los usuarios que registrarán las encuestas en cada empresa.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={form.handleSubmit(handleAddUser)} className="grid gap-6">
                    <div className="grid gap-2">
                        <Label htmlFor="email">Correo Electrónico del Usuario</Label>
                        <Input id="email" type="email" placeholder="usuario@ejemplo.com" {...form.register('email')} />
                        {form.formState.errors.email && <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="password">Contraseña Temporal</Label>
                        <Input id="password" type="password" {...form.register('password')} />
                        {form.formState.errors.password && <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="company">Asignar a Empresa</Label>
                        <Select onValueChange={(value) => form.setValue('companyId', value)} defaultValue={form.getValues('companyId')}>
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccionar una empresa..." />
                            </SelectTrigger>
                            <SelectContent>
                                {companies.map(c => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {form.formState.errors.companyId && <p className="text-sm text-destructive">{form.formState.errors.companyId.message}</p>}
                    </div>

                    <Button type="submit" disabled={form.formState.isSubmitting} className="w-full sm:w-auto">
                        <PlusCircle className="mr-2 h-4 w-4" /> Crear Usuario
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};

export default UsersPage;

    