'use client';
import React, { useEffect, useState } from 'react';
import { firebaseManager, AppUser } from '@/lib/firebase-manager';
import { useRouter } from 'next/navigation';


const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = firebaseManager.onAuthStateChanged((appUser) => {
        if (appUser && appUser.role === 'admin') {
            setUser(appUser);
        } else if (appUser) {
            // Logged in, but not an admin, redirect to safety
            router.push('/dashboard');
        } else {
            // Not logged in at all
            router.push('/');
        }
    });
    return () => unsubscribe();
  }, [router]);
  
  if (!user) {
    // This will show while checking auth state
    return <div>Verificando permisos de administrador...</div>;
  }

  return <>{children}</>;
};

export default AdminLayout;
