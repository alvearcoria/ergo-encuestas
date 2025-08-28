
'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { HealthSurveyForm } from '@/components/health-survey-form';
import { firebaseManager, AppUser, FormValues } from '@/lib/firebase-manager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const NoPermissionPage = () => {
    const router = useRouter();
    return (
        <Card>
            <CardHeader>
                <CardTitle>Acceso Denegado</CardTitle>
                <CardDescription>No tienes los permisos necesarios para acceder a esta funcionalidad.</CardDescription>
            </CardHeader>
            <CardContent>
                <p>Tu rol actual no permite crear o editar encuestas. Por favor, contacta a un administrador si crees que esto es un error.</p>
                <Button onClick={() => router.push('/dashboard')} className="mt-4">
                    Volver al Inicio
                </Button>
            </CardContent>
        </Card>
    );
}


export default function SurveyPage() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [recordToEdit, setRecordToEdit] = useState<FormValues | null>(null);
  const [loading, setLoading] = useState(true);

  const searchParams = useSearchParams();
  const router = useRouter();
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
  
  if (!user || !['admin', 'capturista', 'doctor'].includes(user.role)) {
    return <NoPermissionPage />;
  }

  if (editId && !recordToEdit) {
      return <div>Cargando datos del registro para editar...</div>
  }
  
  // The HealthSurveyForm is now the single top-level component.
  // It will create its own layout using Cards and a form element.
  // This avoids nested scrollable elements.
  return (
    <HealthSurveyForm user={user} recordToEdit={recordToEdit} />
  );
}
