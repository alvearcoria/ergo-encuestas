
'use client';

import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { firebaseManager, Company, AppUser } from '@/lib/firebase-manager';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Users, Check, ChevronsUpDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

const userSchema = z.object({
  email: z.string().email("Correo electrónico inválido."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
  companyIds: z.array(z.string()).min(1, "Debe seleccionar al menos una empresa."),
});

type UserFormValues = z.infer<typeof userSchema>;

const UsersPage = () => {
    const [user, setUser] = useState<AppUser | null>(null);
    const [companies, setCompanies] = useState<Company[]>([]);
    const { toast } = useToast();
    const router = useRouter();

    const form = useForm<UserFormValues>({
        resolver: zodResolver(userSchema),
        defaultValues: { email: '', password: '', companyIds: [] },
    });
    
    const { control, handleSubmit, setValue, watch } = form;
    const selectedCompanyIds = watch('companyIds');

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

    const handleAddUser = async (data: UserFormValues) => {
        try {
            await firebaseManager.createUser(data.email, data.password, 'capturista', data.companyIds);
            toast({ title: "Usuario Creado", description: `Se ha creado el usuario ${data.email}.` });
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
                <CardDescription>Crea cuentas para los usuarios que registrarán las encuestas. Puedes asignarles una o varias empresas.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(handleAddUser)} className="grid gap-6">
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
                        <Label>Asignar a Empresas</Label>
                        <Controller
                            control={control}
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

                    <Button type="submit" disabled={form.formState.isSubmitting} className="w-full sm:w-auto">
                        <PlusCircle className="mr-2 h-4 w-4" /> Crear Usuario
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};

// Componente Multi-Select reutilizable
const MultiSelectCompanies = ({ companies, selected, onChange }: { companies: Company[], selected: string[], onChange: (selected: string[]) => void }) => {
    const [open, setOpen] = useState(false);

    const handleSelect = (companyId: string) => {
        const newSelected = selected.includes(companyId)
            ? selected.filter(id => id !== companyId)
            : [...selected, companyId];
        onChange(newSelected);
    };

    const selectedCompanies = companies.filter(c => selected.includes(c.id));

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
                                            selected.includes(company.id) ? "opacity-100" : "opacity-0"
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
}


export default UsersPage;
