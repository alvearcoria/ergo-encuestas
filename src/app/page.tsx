import { HealthSurveyForm } from '@/components/health-survey-form';

export default function Home() {
  return (
    <div className="bg-background min-h-screen">
      <main className="container mx-auto max-w-5xl px-4 py-8">
        <header className="text-center mb-10">
          <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            Plataforma de Análisis de Salud Laboral
          </h1>
        </header>
        <HealthSurveyForm />
      </main>
    </div>
  );
}
