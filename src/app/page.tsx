
'use client';
import { useState, useEffect } from 'react';
import { HealthSurveyForm } from '@/components/health-survey-form';
import { LoginForm } from '@/components/login-form';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';

export default function Home() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
      setUser(appUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Cargando...</div>;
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
              <span className="text-muted-foreground">{user.email} ({user.role})</span>
              <Button variant="outline" size="icon" onClick={() => firebaseManager.signOut()}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          )}
        </header>
        {user ? <HealthSurveyForm user={user} /> : <LoginForm />}
      </main>
    </div>
  );
}

