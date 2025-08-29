
'use client';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { firebaseManager, AppUser, FormValues } from '@/lib/firebase-manager';
import { HealthSurveyForm } from '@/components/health-survey-form';

export default function SurveyPage() {
    const [user, setUser] = useState<AppUser | null>(null);
    const [recordToEdit, setRecordToEdit] = useState<FormValues | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const searchParams = useSearchParams();

    const recordId = searchParams.get('edit');
    const companyId = searchParams.get('companyId');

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

    useEffect(() => {
        if (!recordId || !companyId) {
            setLoading(false);
            return;
        }

        const fetchRecord = async () => {
            const record = await firebaseManager.getSurveyById(recordId, companyId);
            setRecordToEdit(record);
            setLoading(false);
        };

        fetchRecord();
    }, [recordId, companyId]);
    

    if (loading || !user) {
        return <div>Cargando...</div>;
    }

    if (recordId && !recordToEdit) {
         return <div>Cargando datos para edición...</div>;
    }
    
    return (
        <HealthSurveyForm 
            user={user} 
            isEditing={!!recordId}
            recordToEdit={recordToEdit}
        />
    );
}

    