
'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { LogOut, Home, FileText, Building, Users, FileDown, AreaChart } from 'lucide-react';
import { cn } from '@/lib/utils';


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Cargando...</div>;
  }

  // Ensure user and user.permissions are loaded before rendering nav
  if (!user || !user.permissions) {
    return <div className="flex justify-center items-center min-h-screen">Cargando permisos de usuario...</div>;
  }

  const navItems = [
    { href: '/dashboard', label: 'Inicio', icon: Home, visible: true },
    { href: '/dashboard/survey', label: 'Nueva Encuesta', icon: FileText, visible: user.permissions.canCreateSurvey },
    { href: '/dashboard/records', label: 'Registros', icon: AreaChart, visible: user.permissions.canReadRecords },
    { href: '/dashboard/export', label: 'Exportar', icon: FileDown, visible: user.permissions.canExportData },
  ];

  const adminNavItems = [
      { href: '/dashboard/admin/companies', label: 'Empresas', icon: Building, visible: user.role === 'admin' },
      { href: '/dashboard/admin/users', label: 'Usuarios', icon: Users, visible: user.role === 'admin' },
  ];

  const allNavItems = user.role === 'admin' ? [...navItems, ...adminNavItems] : navItems;


  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-primary">
              <span className="text-lg">Sentinel</span>
            </Link>
          </div>
          <div className="flex-1">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
              {allNavItems.filter(item => item.visible).map((item) => (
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
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
            <div className="w-full flex-1">
               {/* Mobile Nav Trigger can go here */}
            </div>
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
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
