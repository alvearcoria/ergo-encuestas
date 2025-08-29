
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
import { PlusCircle, Trash2, Building } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useRouter } from 'next/navigation';


const companySchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres."),
});

const CompaniesPage = () => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<{ name: string }>({
    resolver: zodResolver(companySchema),
    defaultValues: { name: '' },
  });

  useEffect(() => {
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
        if (appUser && appUser.role === 'admin') {
            setUser(appUser)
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

  const handleAddCompany = async (data: { name: string }) => {
    try {
        const newCompany = await firebaseManager.addCompany(data.name);
        if (newCompany) {
          toast({ title: "Empresa Añadida", description: `Se ha añadido "${data.name}" a la lista.` });
          form.reset();
        }
    } catch(error: any) {
        toast({ title: "Error", description: error.message || "No se pudo añadir la empresa.", variant: "destructive" });
    }
  };

  const handleDeleteCompany = async (companyId: string) => {
    try {
        await firebaseManager.deleteCompany(companyId);
        toast({ title: "Empresa Eliminada" });
    } catch (error: any) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };
  
  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Building />Añadir Nueva Empresa</CardTitle>
                <CardDescription>Crea nuevas empresas para asignar usuarios y registrar encuestas.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={form.handleSubmit(handleAddCompany)} className="flex items-end gap-4">
                    <div className="grid flex-1 gap-2">
                        <Label htmlFor="company-name">Nombre de la Empresa</Label>
                        <Input id="company-name" {...form.register('name')} />
                        {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
                    </div>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir Empresa
                    </Button>
                </form>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Empresas Registradas</CardTitle>
                <CardDescription>Lista de todas las empresas en el sistema.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {companies.length > 0 ? companies.map(company => (
                            <TableRow key={company.id}>
                                <TableCell className="font-medium">{company.name}</TableCell>
                                <TableCell className="text-right">
                                     <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon">
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Esta acción no se puede deshacer. Eliminará la empresa y podría dejar registros de encuestas huérfanos.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDeleteCompany(company.id)}>Eliminar</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                </TableCell>
                            </TableRow>
                        )) : (
                            <TableRow>
                                <TableCell colSpan={2} className="text-center text-muted-foreground">No hay empresas registradas.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </div>
  );
};

export default CompaniesPage;
