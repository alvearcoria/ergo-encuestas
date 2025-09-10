
'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { firebaseManager, Company, AppUser } from '@/lib/firebase-manager';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Trash2, Building, X, Edit, Save } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

const companySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres."),
  areas: z.array(z.object({ value: z.string().min(1, "El área no puede estar vacía.") })).min(1, "Debes añadir al menos un área de trabajo."),
});

type CompanyFormValues = z.infer<typeof companySchema>;

const CompaniesPage = () => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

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

  const handleOpenForm = (company: Company | null = null) => {
    setEditingCompany(company);
    setIsFormOpen(true);
  };

  const handleDeleteCompany = async (companyId: string) => {
    if (user?.role !== 'admin') {
      toast({ title: "Permisos insuficientes", description: "Solo los administradores pueden eliminar empresas.", variant: "destructive" });
      return;
    }
    try {
      await firebaseManager.deleteCompany(companyId);
      toast({ title: "Empresa Eliminada" });
    } catch (error: any) {
        toast({ title: "Error al eliminar", description: error.message, variant: "destructive" });
    }
  };
  
  if (!user) {
    return <div>Cargando...</div>;
  }
  
  const canManage = user.role === 'admin' || user.role === 'doctor';
  const canDelete = user.role === 'admin';

  return (
    <div className="space-y-8">
      {canManage && (
          <CompanyFormDialog 
            isOpen={isFormOpen} 
            setIsOpen={setIsFormOpen} 
            companyToEdit={editingCompany}
            onFinished={() => setCompanies(c => [...c])} // Refresh state hack
            user={user}
          />
      )}
      <Card>
          <CardHeader className="flex flex-row items-center justify-between">
              <div>
                  <CardTitle className="flex items-center gap-2"><Building />Empresas Registradas</CardTitle>
                  <CardDescription>Añade, edita o elimina empresas del sistema.</CardDescription>
              </div>
              {canManage && (
                <Button onClick={() => handleOpenForm(null)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Añadir Empresa
                </Button>
              )}
          </CardHeader>
          <CardContent>
              <Table>
                  <TableHeader>
                      <TableRow>
                          <TableHead>Nombre</TableHead>
                          <TableHead>Áreas de Trabajo</TableHead>
                          {canManage && <TableHead className="text-right">Acciones</TableHead>}
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {companies.length > 0 ? companies.map(company => (
                          <TableRow key={company.id}>
                              <TableCell className="font-medium">{company.name}</TableCell>
                              <TableCell>
                                  <div className="flex flex-wrap gap-1">
                                      {company.areas?.map((area, index) => <Badge key={`${area}-${index}`} variant="secondary">{area}</Badge>)}
                                  </div>
                              </TableCell>
                              {canManage && (
                                <TableCell className="text-right space-x-1">
                                    <Button variant="outline" size="icon" onClick={() => handleOpenForm(company)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    {canDelete && (
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="destructive" size="icon">
                                              <Trash2 className="h-4 w-4" />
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
                                    )}
                                </TableCell>
                              )}
                          </TableRow>
                      )) : (
                          <TableRow>
                              <TableCell colSpan={canManage ? 3 : 2} className="text-center text-muted-foreground">No hay empresas registradas.</TableCell>
                          </TableRow>
                      )}
                  </TableBody>
              </Table>
          </CardContent>
      </Card>
    </div>
  );
};


const CompanyFormDialog = ({ isOpen, setIsOpen, companyToEdit, onFinished, user }: { isOpen: boolean, setIsOpen: (open: boolean) => void, companyToEdit: Company | null, onFinished: () => void, user: AppUser }) => {
    const [hasRecords, setHasRecords] = useState(false);
    const { toast } = useToast();
    const isEditing = !!companyToEdit;

    const form = useForm<CompanyFormValues>({
        resolver: zodResolver(companySchema),
    });
    const { fields, append, remove } = useFieldArray({ control: form.control, name: "areas" });

    useEffect(() => {
        const checkRecords = async () => {
            if (companyToEdit) {
                const recordsExist = await firebaseManager.companyHasSurveys(companyToEdit.id);
                setHasRecords(recordsExist);
            } else {
                setHasRecords(false);
            }
        };

        if (isOpen) {
            checkRecords();
            if (companyToEdit) {
                form.reset({
                    id: companyToEdit.id,
                    name: companyToEdit.name,
                    areas: companyToEdit.areas.map(value => ({ value })),
                });
            } else {
                form.reset({ name: '', areas: [{ value: '' }] });
            }
        }
    }, [isOpen, companyToEdit, form]);

    const onSubmit = async (data: CompanyFormValues) => {
        const areaValues = data.areas.map(a => a.value);
        try {
            if (isEditing && companyToEdit) {
                await firebaseManager.updateCompany(companyToEdit.id, { name: data.name, areas: areaValues });
                toast({ title: "Empresa Actualizada" });
            } else {
                await firebaseManager.addCompany(data.name, areaValues);
                toast({ title: "Empresa Creada" });
            }
            onFinished();
            setIsOpen(false);
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };
    
    if (user.role !== 'admin' && user.role !== 'doctor') return null;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Editar Empresa' : 'Añadir Nueva Empresa'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="company-name">Nombre de la Empresa</Label>
                        <Input id="company-name" {...form.register('name')} disabled={isEditing && hasRecords && user.role !== 'admin'} />
                        {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
                        {isEditing && hasRecords && <p className="text-xs text-muted-foreground mt-1">El nombre no se puede editar porque la empresa ya tiene registros (solo admin puede forzarlo).</p>}
                    </div>

                    <div className="grid gap-4">
                      <Label>Áreas de Trabajo</Label>
                      {fields.map((field, index) => (
                        <div key={field.id} className="flex items-center gap-2">
                           <Input {...form.register(`areas.${index}.value`)} placeholder={`Área ${index + 1}`} />
                           <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length < 2}>
                                <X className="h-4 w-4 text-destructive" />
                           </Button>
                        </div>
                      ))}
                      {form.formState.errors.areas && <p className="text-sm text-destructive">{form.formState.errors.areas.message || form.formState.errors.areas.root?.message}</p>}
                       <Button type="button" variant="outline" size="sm" onClick={() => append({ value: "" })}>
                          <PlusCircle className="mr-2 h-4 w-4"/> Añadir Área
                       </Button>
                    </div>

                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
                        <Button type="submit" disabled={form.formState.isSubmitting}>
                            <Save className="mr-2"/> {isEditing ? 'Guardar Cambios' : 'Añadir Empresa'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default CompaniesPage;
