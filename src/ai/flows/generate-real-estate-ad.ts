'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating structured, professional real estate ads
 * for WhatsApp from raw property details and a property type using AI.
 *
 * - generateRealEstateAd - A function that handles the ad generation process.
 * - GenerateRealEstateAdInput - The input type for the generateRealEstateAd function.
 * - GenerateRealEstateAdOutput - The return type for the generateRealEstateAd function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const PropertyTypeSchema = z.enum(['Standard', 'Commercial', 'Single Room', 'Urgent']);

const GenerateRealEstateAdInputSchema = z.object({
  propertyDetails: z.string().describe('Raw, unstructured property details entered by the agent.'),
  propertyType: PropertyTypeSchema.describe('The type of property being advertised.'),
});
export type GenerateRealEstateAdInput = z.infer<typeof GenerateRealEstateAdInputSchema>;

const GenerateRealEstateAdOutputSchema = z.object({
  formattedAd: z.string().describe('The professionally formatted WhatsApp ad.'),
});
export type GenerateRealEstateAdOutput = z.infer<typeof GenerateRealEstateAdOutputSchema>;

export async function generateRealEstateAd(input: GenerateRealEstateAdInput): Promise<GenerateRealEstateAdOutput> {
  return generateRealEstateAdFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRealEstateAdPrompt',
  input: { schema: GenerateRealEstateAdInputSchema },
  output: { schema: GenerateRealEstateAdOutputSchema },
  prompt: `You are a highly skilled real estate marketing assistant specializing in crafting professional and engaging WhatsApp ads. Your task is to transform raw property details into a structured, easy-to-read advertisement, specifically tailored for WhatsApp.

Follow these guidelines:
- **Structure:** Use clear, concise paragraphs and bullet points if applicable.
- **Formatting:** Use emojis judiciously to enhance readability and appeal. Bold important headers or key information using asterisks (e.g., *Price*, *Location*, *Features*).
- **Tone:** Maintain a professional yet inviting tone.
- **Adaptation:** Tailor the ad content and emphasis based on the 'Property Type'. For 'Urgent' properties, highlight the urgency and call to action more prominently.

Property Type: {{{propertyType}}}

Raw Property Details:
"""
{{{propertyDetails}}}
"""

Please provide only the formatted WhatsApp ad, ensuring it is ready to be copied and pasted directly.
`,
});

const generateRealEstateAdFlow = ai.defineFlow(
  {
    name: 'generateRealEstateAdFlow',
    inputSchema: GenerateRealEstateAdInputSchema,
    outputSchema: GenerateRealEstateAdOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
