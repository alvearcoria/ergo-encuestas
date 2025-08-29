
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { firebaseManager, FormValues, AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Edit, Trash2 } from 'lucide-react';

export function RecordsTable({ records, user }: { records: FormValues[], user: AppUser }) {
    const router = useRouter();
    const { toast } = useToast();

    // const handleEdit = (record: FormValues) => {
    //     if (user.role !== 'admin' && user.role !== 'doctor') {
    //         toast({ title: "Sin Permiso", description: "No tienes permiso para editar registros.", variant: "destructive" });
    //         return;
    //     }
    //     router.push(`/dashboard/survey?edit=${record.id}&companyId=${record.companyId}`);
    // };
  
    const handleDelete = async (record: FormValues) => {
        if (!record.id || !record.companyId) return;
        if (user.role !== 'admin') {
            toast({ title: "Sin Permiso", description: "No tienes permiso para eliminar registros.", variant: "destructive" });
            return;
        }
        try {
            await firebaseManager.deleteSurvey(record.companyId, record.id);
            toast({ title: "Registro Eliminado", description: "El registro ha sido eliminado." });
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: 'destructive' });
        }
    };
    
    if (records.length === 0) {
        return <p className="text-muted-foreground text-center">No hay registros para la empresa seleccionada.</p>;
    }

    return (
        <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Asociado</TableHead>
                        <TableHead>Empresa</TableHead>
                        <TableHead>Puesto</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {records.map(record => (
                        <TableRow key={record.id}>
                            <TableCell className="font-medium">{record.asociado}</TableCell>
                            <TableCell>{record.empresa}</TableCell>
                            <TableCell>{record.puesto}</TableCell>
                            <TableCell className="text-right space-x-2">
                               {/* {(user.role === 'admin' || user.role === 'doctor') && (
                                   <Button variant="outline" size="icon" onClick={() => handleEdit(record)} title="Editar">
                                       <Edit className="w-4 h-4" />
                                   </Button>
                               )} */}
                               {user.role === 'admin' && (
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="destructive" size="icon" title="Eliminar">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Esta acción no se puede deshacer. Esto eliminará permanentemente el registro de {record.asociado}.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDelete(record)}>Eliminar</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                               )}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
