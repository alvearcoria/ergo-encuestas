
'use client';
import { useState, useEffect } from 'react';
import { HealthSurveyForm } from '@/components/health-survey-form';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { useRouter } from 'next/navigation';

export default function SurveyPage() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // onAuthStateChanged is handled by the layout, but we need user data here
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
      if (!appUser) {
        router.push('/'); // Redirect if not authenticated
      } else {
        setUser(appUser);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [router]);

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Cargando datos de usuario...</div>;
  }
  
  if (!user) {
      // This should theoretically not be reached if layout protection is solid
      return null;
  }

  return (
    <HealthSurveyForm user={user} />
  );
}

    