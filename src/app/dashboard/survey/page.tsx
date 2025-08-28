
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { HealthSurveyForm } from '@/components/health-survey-form';

export default function SurveyPage() {
    const [user, setUser] = useState<AppUser | null>(null);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
            if (appUser && (appUser.role === 'admin' || appUser.role === 'doctor' || appUser.role === 'capturista')) {
                setUser(appUser);
            } else {
                router.push('/dashboard');
            }
        });
        return () => unsubscribe();
    }, [router]);

    if (!user) {
        return <div>Cargando...</div>;
    }

    return (
        <HealthSurveyForm user={user} />
    );
}
