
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
      const fetchRecord = async () => {
        // Logic to fetch a record needs to know which company it belongs to.
        // Assuming an admin can edit any record, we need a more robust way to get it.
        // For now, this might fail if the record isn't in the first company of a capturista.
        if(user.companyIds && user.companyIds.length > 0){
             const surveys = await firebaseManager.getSurveysForCompany(user.companyIds[0]);
             const record = surveys.find(s => s.id === editId);
             if (record) {
               setRecordToEdit(record);
             }
        }
        setLoading(false);
      };
      fetchRecord();
    } else if (user) {
      setLoading(false);
    }
  }, [user, editId]);

  if (loading) {
    return <div className="flex justify-center items-center">Cargando...</div>;
  }
  
  if (!user) {
    return <p>Debes iniciar sesión para acceder a esta página.</p>;
  }

  if (editId && !recordToEdit) {
      return <div>Cargando datos del registro para editar...</div>
  }
  
  return (
    <HealthSurveyForm user={user} recordToEdit={recordToEdit} />
  );
}
