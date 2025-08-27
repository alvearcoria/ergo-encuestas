
'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { HealthSurveyForm } from '@/components/health-survey-form';
import { firebaseManager, AppUser, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SurveyPage() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [recordToEdit, setRecordToEdit] = useState<FormValues | null>(null);
  const [loading, setLoading] = useState(true);

  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');

  useEffect(() => {
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
      setUser(appUser);
      if (!appUser) {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user && editId) {
      // If we are in edit mode, fetch the specific record.
      const fetchRecord = async () => {
        const surveys = await firebaseManager.getSurveysForCompany(user.companyId || ''); // This logic may need adjustment for multi-company users
        const record = surveys.find(s => s.id === editId);
        if (record) {
          setRecordToEdit(record);
        }
        setLoading(false);
      };
      fetchRecord();
    } else if (user) {
      // Not editing, just load the form.
      setLoading(false);
    }
  }, [user, editId]);

  if (loading) {
    return <div className="flex justify-center items-center">Cargando...</div>;
  }
  
  if (!user) {
    return <p>Debes iniciar sesión para acceder a esta página.</p>;
  }

  // If we are in edit mode but the record hasn't loaded yet
  if (editId && !recordToEdit) {
      return <div>Cargando datos del registro para editar...</div>
  }
  
  return (
    <HealthSurveyForm user={user} recordToEdit={recordToEdit} />
  );
}
