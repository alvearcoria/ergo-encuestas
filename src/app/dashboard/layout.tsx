
'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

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

  if (!user) {
    return null; // or a redirect component
  }

  return (
     <div className="bg-background min-h-screen">
      <main className="container mx-auto max-w-5xl px-4 py-8">
        <header className="flex justify-between items-center text-center mb-10">
          <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            Sentinel
          </h1>
          {user && (
            <div className="flex items-center gap-4">
              <span className="text-muted-foreground hidden sm:inline">{user.email} ({user.role})</span>
              <Button variant="outline" size="icon" onClick={async () => {
                  await firebaseManager.signOut();
                  router.push('/');
              }}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          )}
        </header>
        {children}
      </main>
    </div>
  );
}
