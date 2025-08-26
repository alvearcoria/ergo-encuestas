import { HealthSurveyForm } from '@/components/health-survey-form';
import { Stethoscope } from 'lucide-react';

export default function Home() {
  return (
    <div className="bg-background min-h-screen">
      <main className="container mx-auto max-w-5xl px-4 py-8">
        <header className="text-center mb-10">
          <div className="inline-flex items-center justify-center bg-primary/10 text-primary p-3 rounded-full mb-4">
            <Stethoscope className="h-10 w-10" />
          </div>
          <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            WorkSight Health
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Plataforma de Análisis de Salud Laboral
          </p>
        </header>
        <HealthSurveyForm />
      </main>
    </div>
  );
}
