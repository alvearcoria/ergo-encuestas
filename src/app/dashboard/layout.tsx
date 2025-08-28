
'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { LogOut, Home, FileText, Building, Users, FileDown, AreaChart, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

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
    <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
      {navItems.filter(item => item.roles.includes(user.role)).map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
            pathname === item.href && 'bg-muted text-primary'
          )}
        >
          <item.icon className="h-4 w-4" />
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

  return (
    <div className="grid h-screen w-full overflow-hidden md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <aside className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-primary">
              <span className="text-lg">amc selmedica</span>
            </Link>
          </div>
          <div className="flex-1">
            <NavItems user={user} pathname={pathname} />
          </div>
        </div>
      </aside>
      <div className="flex flex-col h-screen">
        <header className="flex h-14 shrink-0 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                 <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-primary">
                    <span className="text-lg">amc selmedica</span>
                 </Link>
              </div>
              <NavItems user={user} pathname={pathname} />
            </SheetContent>
          </Sheet>
          <div className="flex-1" />
          <div className="flex items-center gap-4">
              <span className="text-muted-foreground text-sm hidden sm:inline">{user.email} ({user.role})</span>
              <Button variant="outline" size="icon" onClick={async () => {
                  await firebaseManager.signOut();
                  router.push('/');
              }}>
                  <LogOut className="w-4 h-4" />
              </Button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          {children}
        </main>
        <footer className="flex shrink-0 justify-center items-center h-10 border-t bg-muted/40 text-xs text-muted-foreground">
            amc selmedica © {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
