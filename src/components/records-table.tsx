
'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { firebaseManager, FormValues, AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Edit, Trash2, ArrowUp, ArrowDown, ChevronsUpDown } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from './ui/badge';
import type { SortKey, SortDirection } from '@/app/dashboard/records/page';
import { cn } from '@/lib/utils';


export const getMskScore = (record: FormValues) => 
    record.survey1_msk.zonas.reduce((sum, zona) => {
        let score = 0;
        if(zona.qA === 'si') score += 2;
        if(zona.qB === 'si') score += 1;
        if(zona.qC === 'si') score += 3;
        if(zona.qD === 'si') score += 2;
        if(zona.qE === 'si') score += 2;
        return sum + score;
    }, 0);

export const getBipedScore = (record: FormValues) => {
    // Check if score is pre-calculated
    if (typeof record.survey2_biped.scoreTotal === 'number') {
        return record.survey2_biped.scoreTotal;
    }
    // Fallback for older records: calculate on the fly
    const { scoreTotal, ...answers } = record.survey2_biped;
    return Object.values(answers).reduce((s, v) => s + (parseInt(v as string, 10) || 0), 0);
};

interface RecordsTableProps {
    records: FormValues[];
    user: AppUser;
    onSort: (key: SortKey) => void;
    sortKey: SortKey;
    sortDirection: SortDirection;
}

const SortableHeader = ({ title, sortKey, currentSortKey, currentSortDirection, onSort }: { title: string, sortKey: SortKey, currentSortKey: SortKey, currentSortDirection: SortDirection, onSort: (key: SortKey) => void }) => {
    const isActive = sortKey === currentSortKey;
    const Icon = isActive ? (currentSortDirection === 'asc' ? ArrowUp : ArrowDown) : ChevronsUpDown;
    return (
        <TableHead>
            <Button variant="ghost" onClick={() => onSort(sortKey)} className="px-2 py-1 h-auto">
                {title}
                <Icon className={cn("ml-2 h-4 w-4", !isActive && "text-muted-foreground/50")}/>
            </Button>
        </TableHead>
    );
};

export function RecordsTable({ records, user, onSort, sortKey, sortDirection }: RecordsTableProps) {
    const router = useRouter();
    const { toast } = useToast();

    const handleEdit = (record: FormValues) => {
        if (user.role !== 'admin' && user.role !== 'doctor') {
            toast({ title: "Sin Permiso", description: "No tienes permiso para editar registros.", variant: "destructive" });
            return;
        }
        router.push(`/dashboard/survey?edit=${record.id}&companyId=${record.companyId}`);
    };
  
    const handleDelete = async (record: FormValues) => {
        if (!record.id || !record.companyId) return;
        if (user.role !== 'admin') {
            toast({ title: "Sin Permiso", description: "No tienes permiso para eliminar registros.", variant: "destructive" });
            return;
        }
        try {
            await firebaseManager.deleteSurvey(record.companyId, record.id);
            toast({ title: "Registro Desactivado", description: "El registro ha sido marcado como eliminado (borrado lógico)." });
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: 'destructive' });
        }
    };
    
    if (records.length === 0) {
        return <p className="text-muted-foreground text-center py-8">No se encontraron registros que coincidan con los filtros.</p>;
    }

    return (
        <div className="overflow-x-auto">
            <TooltipProvider>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <SortableHeader title="Asociado" sortKey="asociado" currentSortKey={sortKey} currentSortDirection={sortDirection} onSort={onSort} />
                            <SortableHeader title="Puesto" sortKey="puesto" currentSortKey={sortKey} currentSortDirection={sortDirection} onSort={onSort} />
                            <SortableHeader title="Puntos Enc. 1" sortKey="mskScore" currentSortKey={sortKey} currentSortDirection={sortDirection} onSort={onSort} />
                            <SortableHeader title="Puntos Enc. 2" sortKey="bipedScore" currentSortKey={sortKey} currentSortDirection={sortDirection} onSort={onSort} />
                            <SortableHeader title="Fecha Creación" sortKey="createdAt" currentSortKey={sortKey} currentSortDirection={sortDirection} onSort={onSort} />
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {records.map(record => (
                            <TableRow key={record.id}>
                                <TableCell className="font-medium">{record.subject.asociado}</TableCell>
                                <TableCell>{record.subject.puesto}</TableCell>
                                <TableCell><Badge variant="outline">{getMskScore(record)}</Badge></TableCell>
                                <TableCell><Badge variant="outline">{getBipedScore(record)}</Badge></TableCell>
                                <TableCell>
                                    {record.audit.createdAt?.seconds 
                                        ? format(new Date(record.audit.createdAt.seconds * 1000), 'dd/MM/yyyy HH:mm') 
                                        : 'Fecha no disponible'}
                                </TableCell>
                                <TableCell className="text-right space-x-2">
                                {(user.role === 'admin' || user.role === 'doctor') && (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="outline" size="icon" onClick={() => handleEdit(record)}>
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Editar Registro</p></TooltipContent>
                                    </Tooltip>
                                )}
                                {user.role === 'admin' && (
                                        <AlertDialog>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive" size="icon">
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                            </TooltipTrigger>
                                            <TooltipContent><p>Eliminar Registro</p></TooltipContent>
                                        </Tooltip>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Esta acción no eliminará el registro permanentemente, sino que lo marcará como eliminado (borrado lógico).
                                            </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(record)}>Desactivar Registro</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                        </AlertDialog>
                                )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TooltipProvider>
        </div>
    );
}
