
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


const NavLogo = () => (
    <Link href="/dashboard" className="flex items-center gap-3 px-4 text-white">
        <div className="bg-primary p-2 rounded-lg">
            <PlusCircle className="h-6 w-6 text-primary-foreground" />
        </div>
        <span className="text-xl font-bold tracking-tight">amc selmedica</span>
    </Link>
)

const NavItems = ({ user, pathname }: { user: AppUser, pathname: string }) => {
  const navItems = [
    { href: '/dashboard', label: 'Inicio', icon: Home, roles: ['admin', 'doctor', 'capturista'] },
    { href: '/dashboard/survey', label: 'Nueva Encuesta', icon: FileText, roles: ['admin', 'capturista', 'doctor'] },
    { href: '/dashboard/records', label: 'Registros', icon: AreaChart, roles: ['admin', 'doctor'] },
    { href: '/dashboard/export', label: 'Exportar', icon: FileDown, roles: ['admin', 'doctor'] },
    { href: '/dashboard/companies', label: 'Empresas', icon: Building, roles: ['admin', 'doctor'] },
    { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users, roles: ['admin'] },
  ];

  return (
    <nav className="grid items-start px-4 text-sm font-medium">
      {navItems.filter(item => item.roles.includes(user.role)).map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-3 text-gray-300 transition-all hover:bg-gray-700 hover:text-white',
            pathname.startsWith(item.href) && item.href !== '/dashboard' ? 'bg-gray-700 text-primary' : '',
            pathname === item.href && item.href === '/dashboard' ? 'bg-gray-700 text-primary' : ''
          )}
        >
          <item.icon className="h-5 w-5" />
          {item.label}
        </Link>
      ))}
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
    <div className="grid h-screen w-full overflow-hidden md:grid-cols-[280px_1fr]">
      {/* --- Desktop Sidebar --- */}
      <aside className="hidden md:flex flex-col bg-gray-900 text-white">
        <div className="flex h-[60px] items-center border-b border-gray-800">
          <NavLogo />
        </div>
        <div className="flex-1 py-4">
            <NavItems user={user} pathname={pathname} />
        </div>
      </aside>

      <div className="flex flex-col h-screen">
        <header className="flex h-14 shrink-0 items-center gap-4 border-b bg-gray-900 text-white px-4 lg:h-[60px] lg:px-6 border-gray-800">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden bg-gray-800 hover:bg-gray-700 border-gray-700 hover:border-gray-600">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0 bg-gray-900 text-white border-r-0">
               <div className="flex h-[60px] items-center border-b border-gray-800">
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
                  <p className='font-semibold text-sm'>{user.name}</p>
                  <p className='text-xs text-muted-foreground'>{user.email}</p>
              </div>
              <Badge variant="secondary">{roleLabels[user.role]}</Badge>
              <Button variant="outline" size="icon" onClick={async () => {
                  await firebaseManager.signOut();
                  router.push('/');
              }} className="bg-gray-800 hover:bg-gray-700 border-gray-700 hover:border-gray-600">
                  <LogOut className="w-4 h-4" />
              </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-gray-100 dark:bg-gray-950 p-4 lg:p-6">
          {children}
        </main>
        
        <footer className="flex shrink-0 justify-center items-center h-10 border-t bg-gray-900 text-xs text-muted-foreground border-gray-800">
            amc selmedica © {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
