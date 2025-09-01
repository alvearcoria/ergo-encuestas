
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoginForm } from '@/components/login-form';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';

export default function Home() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
      setUser(appUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);


  if (loading || user) {
    return <div className="flex justify-center items-center min-h-screen">Cargando...</div>;
  }

  return (
    <div className="bg-background min-h-screen">
      <main className="container mx-auto max-w-5xl px-4 py-8 flex flex-col items-center justify-center min-h-[80vh]">
        <header className="text-center mb-10">
          <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            WorkSight Health
          </h1>
           <p className="mt-4 text-lg text-muted-foreground">Plataforma de Análisis de Salud Laboral</p>
        </header>
        <LoginForm />
      </main>
    </div>
  );
}
