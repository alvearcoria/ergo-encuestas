
'use client';
import React from 'react';
import { useRouter } from 'next/navigation';

// This page now only redirects. The actual content is in /dashboard/survey
export default function SurveyPageRedirect() {
  const router = useRouter();
  React.useEffect(() => {
    router.replace('/dashboard/survey');
  }, [router]);
  return null;
}
