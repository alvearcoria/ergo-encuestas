
'use client';

import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { firebaseManager, Company, AppUser, UserRole, USER_ROLES } from '@/lib/firebase-manager';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Users, Check, ChevronsUpDown, Edit, Trash2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


const userFormSchema = z.object({
  uid: z.string().optional(),
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres."),
  email: z.string().email("Correo electrónico inválido."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres.").optional(),
  companyIds: z.array(z.string()).min(1, "Debe seleccionar al menos una empresa."),
  role: z.enum(USER_ROLES, { required_error: "Debe seleccionar un rol." }),
}).refine(data => data.uid || data.password, {
    message: "La contraseña es requerida para nuevos usuarios.",
    path: ["password"],
});

type UserFormValues = z.infer<typeof userFormSchema>;

const roleLabels: { [key in UserRole]: string } = {
    admin: 'Administrador',
    capturista: 'Capturista',
    doctor: 'Doctor',
};

// Filter out the 'admin' role for the UI selection
const assignableRoles = USER_ROLES.filter(role => role !== 'admin');


const UsersPage = () => {
    const [users, setUsers] = useState<AppUser[]>([]);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<AppUser | null>(null);
    const [currentUser, setCurrentUser] = useState<AppUser | null>(null);

    const { toast } = useToast();

    useEffect(() => {
        const unsubscribeAuth = firebaseManager.onAuthStateChanged(setCurrentUser);
        const unsubscribeUsers = firebaseManager.onUsers((newUsers, error) => {
            if (error) {
                toast({ title: "Error", description: `Error al cargar usuarios: ${error}`, variant: "destructive"});
            } else {
                 // Filter out the admin user from the list
                setUsers(newUsers.filter(user => user.role !== 'admin'));
            }
        });
        const unsubscribeCompanies = firebaseManager.onCompanies(setCompanies, { role: 'admin' } as AppUser);
        return () => {
            unsubscribeAuth();
            unsubscribeUsers();
            unsubscribeCompanies();
        };
    }, [toast]);

    const handleOpenDialog = (user: AppUser | null = null) => {
        setEditingUser(user);
        setIsDialogOpen(true);
    };
    
    const handleDeleteUser = async (userToDelete: AppUser) => {
        try {
            await firebaseManager.deleteUser(userToDelete);
            toast({ title: "Usuario Eliminado", description: "El usuario ha sido eliminado del sistema." });
        } catch (error: any) {
            toast({ title: "Error", description: error.message || "No se pudo eliminar el usuario.", variant: "destructive" });
        }
    };

    if (!currentUser || currentUser.role !== 'admin') {
        return <NoPermissionPage />;
    }

    return (
        <div className="space-y-8">
            <UserFormDialog
                isOpen={isDialogOpen}
                setIsOpen={setIsDialogOpen}
                companies={companies}
                userToEdit={editingUser}
            />
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2"><Users />Gestionar Usuarios</CardTitle>
                        <CardDescription>Crea, edita y elimina cuentas de usuarios.</CardDescription>
                    </div>
                    <Button onClick={() => handleOpenDialog(null)}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir Usuario
                    </Button>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nombre</TableHead>
                                <TableHead>Correo Electrónico</TableHead>
                                <TableHead>Rol</TableHead>
                                <TableHead>Empresas Asignadas</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.length > 0 ? users.map(user => {
                                const userCompanies = companies.filter(c => (user.companyIds || []).includes(c.id));
                                return (
                                <TableRow key={user.uid}>
                                    <TableCell className="font-medium">{user.name}</TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell><Badge variant="outline">{roleLabels[user.role]}</Badge></TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {userCompanies.map(c => <Badge key={c.id} variant="secondary">{c.name}</Badge>)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right space-x-2">
                                        <Button variant="outline" size="icon" onClick={() => handleOpenDialog(user)}>
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                         <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="icon" disabled={user.uid === currentUser?.uid}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                <AlertDialogTitle>¿Estás seguro de eliminar a {user.email}?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Esta acción no se puede deshacer. Eliminará el perfil de usuario.
                                                </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteUser(user)}>Eliminar</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            )}) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-muted-foreground">No hay usuarios registrados.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
};

const UserFormDialog = ({ isOpen, setIsOpen, companies, userToEdit }: { isOpen: boolean, setIsOpen: (open: boolean) => void, companies: Company[], userToEdit: AppUser | null }) => {
    const { toast } = useToast();
    const isEditing = !!userToEdit;

    const form = useForm<UserFormValues>({
        resolver: zodResolver(userFormSchema),
        defaultValues: {
            name: '',
            email: '',
            password: '',
            companyIds: [],
            role: 'capturista',
        },
    });

    useEffect(() => {
        if (userToEdit) {
            form.reset({
                uid: userToEdit.uid,
                name: userToEdit.name || '',
                email: userToEdit.email || '',
                companyIds: userToEdit.companyIds || [],
                role: userToEdit.role,
                password: '',
            });
        } else {
            form.reset({
                uid: undefined,
                name: '',
                email: '',
                password: '',
                companyIds: [],
                role: 'capturista',
            });
        }
    }, [userToEdit, form, isOpen]);

    const onSubmit = async (data: UserFormValues) => {
        try {
            if (isEditing && userToEdit) {
                await firebaseManager.updateUser(userToEdit.uid, { name: data.name, companyIds: data.companyIds, role: data.role });
                toast({ title: "Usuario Actualizado", description: `Se han guardado los cambios para ${data.email}.` });
            } else if (data.password) {
                await firebaseManager.createUser(data.name, data.email, data.password, data.role, data.companyIds);
                toast({ title: "Usuario Creado", description: `Se ha creado el usuario ${data.email}.` });
            }
            setIsOpen(false);
        } catch (error: any) {
            console.error("Error creando/actualizando usuario:", error);
            const message = error.code === 'auth/email-already-in-use' 
                ? 'El correo electrónico ya está en uso.' 
                : error.message || 'No se pudo procesar la solicitud.';
            toast({ title: "Error", description: message, variant: "destructive" });
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Editar Usuario' : 'Añadir Nuevo Usuario'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Nombre del Usuario</Label>
                            <Input id="name" placeholder="Juan Pérez" {...form.register('name')} />
                            {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="role">Rol del Usuario</Label>
                            <Controller
                                name="role"
                                control={form.control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <SelectTrigger><SelectValue placeholder="Seleccionar rol..." /></SelectTrigger>
                                        <SelectContent>
                                            {assignableRoles.map(role => (
                                                <SelectItem key={role} value={role}>{roleLabels[role]}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                             {form.formState.errors.role && <p className="text-sm text-destructive">{form.formState.errors.role.message}</p>}
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="email">Correo Electrónico</Label>
                        <Input id="email" type="email" placeholder="usuario@ejemplo.com" {...form.register('email')} disabled={isEditing} />
                        {form.formState.errors.email && <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>}
                    </div>

                    {!isEditing && (
                        <div className="grid gap-2">
                            <Label htmlFor="password">Contraseña</Label>
                            <Input id="password" type="password" {...form.register('password')} />
                            {form.formState.errors.password && <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>}
                        </div>
                    )}
                    
                    <div className="grid gap-2">
                        <Label>Asignar a Empresas</Label>
                         <Controller
                            control={form.control}
                            name="companyIds"
                            render={({ field }) => (
                                <MultiSelectCompanies
                                    companies={companies}
                                    selected={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                        {form.formState.errors.companyIds && <p className="text-sm text-destructive">{form.formState.errors.companyIds.message}</p>}
                    </div>

                    <DialogFooter>
                        <Button type="submit" disabled={form.formState.isSubmitting}>
                            {isEditing ? 'Guardar Cambios' : 'Crear Usuario'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

const MultiSelectCompanies = ({ companies, selected, onChange }: { companies: Company[], selected: string[], onChange: (selected: string[]) => void }) => {
    const [open, setOpen] = useState(false);

    const handleSelect = (companyId: string) => {
        const currentSelected = selected || [];
        const newSelected = currentSelected.includes(companyId)
            ? currentSelected.filter(id => id !== companyId)
            : [...currentSelected, companyId];
        onChange(newSelected);
    };

    const selectedCompanies = companies.filter(c => (selected || []).includes(c.id));

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between h-auto min-h-10"
                >
                    <div className="flex flex-wrap gap-1">
                        {selectedCompanies.length > 0 ? (
                            selectedCompanies.map(c => <Badge key={c.id} variant="secondary">{c.name}</Badge>)
                        ) : (
                            "Seleccionar empresas..."
                        )}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandInput placeholder="Buscar empresa..." />
                    <CommandList>
                        <CommandEmpty>No se encontraron empresas.</CommandEmpty>
                        <CommandGroup>
                            {companies.map((company) => (
                                <CommandItem
                                    key={company.id}
                                    value={company.name}
                                    onSelect={() => handleSelect(company.id)}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            (selected || []).includes(company.id) ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {company.name}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
};


const NoPermissionPage = () => {
    const router = useRouter();
    return (
        <Card>
            <CardHeader>
                <CardTitle>Acceso Denegado</CardTitle>
                <CardDescription>No tienes los permisos necesarios para ver esta página.</CardDescription>
            </CardHeader>
            <CardContent>
                <p>Por favor, contacta a un administrador si crees que esto es un error.</p>
                <Button onClick={() => router.push('/dashboard')} className="mt-4">
                    Volver al Inicio
                </Button>
            </CardContent>
        </Card>
    );
}

export default UsersPage;

    