
'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { LogOut, Home, FileText, Building, Users, FileDown, AreaChart, Menu, PlusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Toaster } from "@/components/ui/toaster"


const NavLogo = ({ className }: { className?: string }) => (
    <Link href="/dashboard" className={cn("flex items-center gap-3 text-white", className)}>
        <div className="bg-primary p-2 rounded-lg">
            <PlusCircle className="h-6 w-6 text-primary-foreground" />
        </div>
        <span className="text-xl font-bold tracking-tight">AMC SELMedica</span>
    </Link>
)

const NavItems = ({ user, pathname }: { user: AppUser, pathname: string }) => {
  const navItems = [
    { href: '/dashboard', label: 'Inicio', icon: Home, roles: ['admin', 'doctor', 'capturista'] },
    // { href: '/dashboard/survey', label: 'Nueva Encuesta', icon: FileText, roles: ['admin', 'capturista', 'doctor'] },
    { href: '/dashboard/records', label: 'Registros', icon: AreaChart, roles: ['admin', 'doctor', 'capturista'] },
    { href: '/dashboard/export', label: 'Exportar', icon: FileDown, roles: ['admin', 'doctor'] },
    { href: '/dashboard/companies', label: 'Empresas', icon: Building, roles: ['admin', 'doctor'] },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users, roles: ['admin'] },
  ];

  return (
    <nav className="grid items-start px-4 text-sm font-medium">
      {navItems.filter(item => item.roles.includes(user.role)).map((item) => {
        const isActive = (pathname.startsWith(item.href) && item.href !== '/dashboard') || (pathname === item.href);
        return (
            <Link
            key={item.label}
            href={item.href}
            className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-3 text-blue-200 transition-all hover:bg-white/10 hover:text-white',
                isActive ? 'bg-white/5 text-white font-semibold' : ''
            )}
            >
            <item.icon className={cn("h-5 w-5", isActive ? "text-primary" : "")} />
            {item.label}
            </Link>
        )
      })}
    </nav>
  );
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
      if (!appUser) {
        router.push('/');
      } else {
        setUser(appUser);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [router]);

  if (loading || !user) {
    return <div className="flex justify-center items-center min-h-screen">Cargando...</div>;
  }
  
  const roleLabels: { [key in AppUser['role']]: string } = {
    admin: 'Administrador',
    capturista: 'Capturista',
    doctor: 'Doctor',
  };

  return (
    <div className="grid md:grid-cols-[280px_1fr] w-full min-h-screen bg-slate-900">
      {/* --- Desktop Sidebar (Fixed) --- */}
      <aside className="hidden md:flex flex-col bg-slate-900 text-white border-r border-slate-800">
        <div className="flex h-20 items-center px-6">
          <NavLogo />
        </div>
        <div className="flex-1 py-4">
            <NavItems user={user} pathname={pathname} />
        </div>
      </aside>

      {/* --- Main Content Area (Header, Main, Footer) --- */}
      <div className="flex flex-col h-screen">
        <header className="flex h-20 shrink-0 items-center gap-4 border-b border-slate-800 bg-slate-900 text-white px-4 md:px-8">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden bg-slate-800 hover:bg-slate-700 border-slate-700 hover:border-slate-600 text-white">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0 bg-slate-900 text-white border-r-0">
               <div className="flex h-20 items-center border-b border-slate-800 px-6">
                 <NavLogo />
               </div>
               <div className="flex-1 py-4">
                 <NavItems user={user} pathname={pathname} />
               </div>
            </SheetContent>
          </Sheet>
          
          <div className="flex-1" />

          <div className="flex items-center gap-4">
              <div className='text-right hidden sm:block'>
                  <p className='font-semibold text-sm text-white'>{user.name}</p>
                  <p className='text-xs text-slate-400'>{user.email}</p>
              </div>
              <Badge variant="secondary">{roleLabels[user.role]}</Badge>
              <Button variant="outline" size="icon" onClick={async () => {
                  await firebaseManager.signOut();
                  router.push('/');
              }} className="bg-slate-800 hover:bg-slate-700 border-slate-700 hover:border-slate-600 text-white">
                  <LogOut className="w-4 h-4" />
              </Button>
          </div>
        </header>

        {/* --- Scrollable Content --- */}
        <main className="flex-1 overflow-y-auto bg-white dark:bg-gray-950 p-4 lg:p-8 rounded-tl-2xl">
          {children}
        </main>
        
        <footer className="flex shrink-0 justify-center items-center h-12 bg-slate-900 text-xs text-slate-500 border-t border-slate-800">
            AMC SELMedica © {new Date().getFullYear()}
        </footer>
        <Toaster />
      </div>
    </div>
  );
}
