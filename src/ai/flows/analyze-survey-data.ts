'use server';
/**
 * @fileOverview Un flujo de Genkit para analizar datos de encuestas de salud laboral.
 *
 * - analyzeSurveyData - Una función que responde preguntas en lenguaje natural sobre los datos de la encuesta.
 * - SurveyAnalysisInput - El tipo de entrada para la función.
 */

import { ai } from '@/ai/genkit';
import { FormValues } from '@/lib/firebase-manager';
import { z } from 'zod';

const SurveyAnalysisInputSchema = z.object({
  query: z.string().describe('La pregunta en lenguaje natural del usuario sobre los datos de la encuesta.'),
  records: z.array(z.any()).describe('Un array de objetos de registro de la encuesta en formato JSON.'),
});
export type SurveyAnalysisInput = z.infer<typeof SurveyAnalysisInputSchema>;

export async function analyzeSurveyData(input: SurveyAnalysisInput): Promise<string> {
  return analysisFlow(input);
}

const analysisFlow = ai.defineFlow(
  {
    name: 'surveyAnalysisFlow',
    inputSchema: SurveyAnalysisInputSchema,
    outputSchema: z.string(),
  },
  async ({ query, records }) => {
    const prompt = `
        Eres un asistente experto en análisis de datos de salud laboral. Tu tarea es responder preguntas sobre el siguiente conjunto de datos de encuestas.
        Los datos están en formato JSON.

        Aquí está la estructura de un registro de encuesta:
        - subject: Información demográfica (edad, genero, puesto, etc.).
        - survey1_msk: Encuesta de molestias músculo-esqueléticas. Contiene un array 'zonas' con 9 objetos, uno para cada zona corporal. Cada objeto tiene preguntas (qA a qE) con respuestas "si" o "no".
        - survey2_biped: Encuesta de riesgo por bipedestación. Contiene respuestas numéricas (de 1 a 3) para varias preguntas.

        Cálculos importantes:
        - Puntuación Encuesta 1 (MSK): Por cada zona, suma los siguientes puntos si la respuesta es "si": qA=2, qB=1, qC=3, qD=2, qE=2. El puntaje total es la suma de los puntajes de las 9 zonas.
        - Puntuación Encuesta 2 (Bipedestación): Es la suma de los valores numéricos de todas sus respuestas (bipedestacion, postura, superficie, etc.). El puntaje va de 7 a 21.

        Contexto de la pregunta:
        - La pregunta del usuario es: "${query}"
        - El conjunto de datos a analizar es:
        \`\`\`json
        ${JSON.stringify(records, null, 2)}
        \`\`\`

        Por favor, analiza los datos y responde a la pregunta del usuario de manera concisa y precisa.
        Si la pregunta requiere un cálculo, realízalo y muestra el resultado. Si la pregunta es sobre un subconjunto de datos, filtra los registros apropiadamente.
        Si no puedes responder la pregunta con los datos proporcionados, indícalo claramente.
        Proporciona solo la respuesta a la pregunta, sin añadir diálogos o frases introductorias como "Claro, aquí tienes la respuesta".
      `;
      
    const { text } = await ai.generate({
      prompt,
      model: 'googleai/gemini-1.5-flash',
    });

    return text;
  }
);
