
'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { HealthSurveyForm } from '@/components/health-survey-form';
import { firebaseManager, AppUser, FormValues } from '@/lib/firebase-manager';

export default function SurveyPage() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [recordToEdit, setRecordToEdit] = useState<FormValues | null>(null);
  const [loading, setLoading] = useState(true);

  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const companyId = searchParams.get('companyId');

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
    if (user && editId && companyId) {
      const fetchRecord = async () => {
        const record = await firebaseManager.getSurveyById(editId, companyId);
        if (record) {
          setRecordToEdit(record);
        } else {
            console.error("No se encontró el registro para editar o no se tienen permisos.");
        }
        setLoading(false);
      };
      fetchRecord();
    } else if (user) {
      setLoading(false);
    }
  }, [user, editId, companyId]);

  if (loading) {
    return <div className="flex justify-center items-center">Cargando...</div>;
  }
  
  if (!user || (user.role !== 'admin' && user.role !== 'capturista')) {
    return <p>No tienes permiso para acceder a esta página.</p>;
  }

  if (editId && !recordToEdit) {
      return <div>Cargando datos del registro para editar...</div>
  }
  
  return (
    <HealthSurveyForm user={user} recordToEdit={recordToEdit} />
  );
}
