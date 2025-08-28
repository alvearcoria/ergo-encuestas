
'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { firebaseManager, Company, AppUser } from '@/lib/firebase-manager';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Trash2, Building, X } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';


const companySchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres."),
  areas: z.array(z.object({ value: z.string().min(1, "El área no puede estar vacía.") })).min(2, "Debes añadir al menos dos áreas de trabajo."),
});

type CompanyFormValues = z.infer<typeof companySchema>;

const CompaniesPage = () => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: { name: '', areas: [{ value: '' }, { value: '' }] },
  });
  
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "areas"
  });

  useEffect(() => {
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
        if (appUser && (appUser.role === 'admin' || appUser.role === 'doctor')) {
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

  const handleAddCompany = async (data: CompanyFormValues) => {
    const areaValues = data.areas.map(a => a.value);
    const newCompany = await firebaseManager.addCompany(data.name, areaValues);
    if (newCompany) {
      toast({ title: "Empresa Añadida", description: `Se ha añadido "${data.name}" a la lista.` });
      form.reset();
    } else {
        toast({ title: "Error", description: "No se pudo añadir la empresa.", variant: "destructive" });
    }
  };

  const handleDeleteCompany = async (companyId: string) => {
    // Here you might want to add extra checks, e.g., are there any users or surveys associated with this company?
    await firebaseManager.deleteCompany(companyId);
    toast({ title: "Empresa Eliminada" });
  };
  
  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Building />Añadir Nueva Empresa</CardTitle>
                <CardDescription>Crea nuevas empresas y define sus áreas de trabajo para registrar encuestas.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={form.handleSubmit(handleAddCompany)} className="space-y-6">
                    <div className="grid gap-2">
                        <Label htmlFor="company-name">Nombre de la Empresa</Label>
                        <Input id="company-name" {...form.register('name')} />
                        {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
                    </div>

                    <div className="grid gap-4">
                      <Label>Áreas de Trabajo</Label>
                      {fields.map((field, index) => (
                        <div key={field.id} className="flex items-center gap-2">
                           <Input {...form.register(`areas.${index}.value`)} placeholder={`Área ${index + 1}`} />
                           <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length <= 2}>
                                <X className="h-4 w-4 text-destructive" />
                           </Button>
                        </div>
                      ))}
                      {form.formState.errors.areas && <p className="text-sm text-destructive">{form.formState.errors.areas.message || form.formState.errors.areas.root?.message}</p>}
                       <Button type="button" variant="outline" size="sm" onClick={() => append({ value: "" })}>
                          <PlusCircle className="mr-2 h-4 w-4"/> Añadir Área
                       </Button>
                    </div>

                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        Añadir Empresa
                    </Button>
                </form>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Empresas Registradas</CardTitle>
                <CardDescription>Lista de todas las empresas y sus áreas de trabajo en el sistema.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Áreas de Trabajo</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {companies.length > 0 ? companies.map(company => (
                            <TableRow key={company.id}>
                                <TableCell className="font-medium">{company.name}</TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                        {company.areas?.map(area => <Badge key={area} variant="secondary">{area}</Badge>)}
                                    </div>
                                </TableCell>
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
                                            Esta acción no se puede deshacer. Eliminará la empresa y todas sus áreas de trabajo.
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
                                <TableCell colSpan={3} className="text-center text-muted-foreground">No hay empresas registradas.</TableCell>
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
