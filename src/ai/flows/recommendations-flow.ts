'use server';
/**
 * @fileOverview A flow for generating health recommendations based on survey data.
 *
 * - generateRecommendations - A function that generates recommendations.
 * - GenerateRecommendationsInput - The input type for the generateRecommendations function.
 * - GenerateRecommendationsOutput - The return type for the generateRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SurveyRecordSchema = z.object({
  id: z.string().optional(),
  empresa: z.string(),
  asociado: z.string(),
  edad: z.number(),
  genero: z.string(),
  peso: z.number(),
  talla: z.number(),
  puesto: z.string(),
  tiempoPuesto: z.number(),
  tiempoEmpresa: z.number(),
  area: z.string(),
  tipoCargaFisica: z.array(z.string()).optional(),
  tipoRiesgo: z.array(z.string()).optional(),
  enfermedades: z.array(z.string()).optional(),
  survey1: z.array(z.object({
    qA: z.string(), qB: z.string(), qC: z.string(), qD: z.string(), qE: z.string()
  })),
  survey2: z.object({
    bipedestacion: z.string(), postura: z.string(), superficie: z.string(),
    calzado: z.string(), espacio: z.string(), malestares: z.string(), pausas: z.string()
  })
});

const GenerateRecommendationsInputSchema = z.object({
  records: z.array(SurveyRecordSchema).describe("An array of health survey records."),
});
export type GenerateRecommendationsInput = z.infer<typeof GenerateRecommendationsInputSchema>;

const GenerateRecommendationsOutputSchema = z.object({
  recommendations: z.string().describe("A list of recommendations based on the provided survey data, formatted as a single string with bullet points."),
});
export type GenerateRecommendationsOutput = z.infer<typeof GenerateRecommendationsOutputSchema>;

export async function generateRecommendations(input: GenerateRecommendationsInput): Promise<GenerateRecommendationsOutput> {
  return recommendationsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRecommendationsPrompt',
  input: {schema: GenerateRecommendationsInputSchema},
  output: {schema: GenerateRecommendationsOutputSchema},
  prompt: `You are an expert occupational health and ergonomics analyst.
Your task is to analyze the provided health survey data and generate a set of actionable recommendations to improve workplace health and safety.

Analyze the following JSON data which contains an array of survey records:
{{{json records}}}

Based on your analysis, provide a concise list of recommendations. Focus on the most prevalent risks, affected body parts, high-risk job roles, and areas. The recommendations should be practical and aimed at reducing musculoskeletal disorders and risks from prolonged standing.

Structure your output as a single string containing a bulleted list (using '*' for bullet points).

Example output format:
"* Recommendation 1...\n* Recommendation 2...\n* Recommendation 3..."
`,
});

const recommendationsFlow = ai.defineFlow(
  {
    name: 'recommendationsFlow',
    inputSchema: GenerateRecommendationsInputSchema,
    outputSchema: GenerateRecommendationsOutputSchema,
  },
  async input => {
    if (input.records.length === 0) {
      return { recommendations: "No data provided to generate recommendations." };
    }
    const {output} = await prompt(input);
    return output!;
  }
);
