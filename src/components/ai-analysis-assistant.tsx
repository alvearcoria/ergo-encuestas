'use client';
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, Loader2 } from 'lucide-react';
import { FormValues } from '@/lib/firebase-manager';
import { analyzeSurveyData } from '@/ai/flows/analyze-survey-data';

interface AIAnalysisAssistantProps {
  records: FormValues[];
}

export function AIAnalysisAssistant({ records }: AIAnalysisAssistantProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResponse('');

    try {
      // Convert records to a plain JSON object to avoid serialization issues with Server Actions
      const plainRecords = JSON.parse(JSON.stringify(records));
      const result = await analyzeSurveyData({ query, records: plainRecords });
      setResponse(result);
    } catch (error: any) {
      console.error('Error analyzing survey data:', error);
      toast({
        title: 'Error del Asistente de IA',
        description: error.message || 'No se pudo procesar la solicitud.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-slate-900 text-white border-slate-800 no-print">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="text-primary" />
          Asistente de Análisis con IA
        </CardTitle>
        <CardDescription className="text-slate-400">
          Haz una pregunta en lenguaje natural sobre los datos de esta empresa.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="ai-query" className="text-slate-300">
              Tu pregunta
            </Label>
            <div className="flex gap-2">
              <Input
                id="ai-query"
                placeholder="Ej: ¿Cuál es la edad promedio de los encuestados?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={loading}
                className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
              />
              <Button type="submit" disabled={loading || !query.trim()}>
                {loading ? <Loader2 className="animate-spin" /> : 'Preguntar'}
              </Button>
            </div>
          </div>
        </form>

        {loading && (
          <div className="mt-4 flex items-center justify-center gap-2 text-slate-400">
            <Loader2 className="animate-spin" />
            Analizando y generando respuesta...
          </div>
        )}

        {response && (
          <div className="mt-6">
            <h3 className="font-semibold text-lg text-white mb-2">Respuesta:</h3>
            <div className="prose prose-invert prose-p:text-slate-300 prose-strong:text-white bg-slate-800/50 rounded-lg p-4 whitespace-pre-wrap">
                {response}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
