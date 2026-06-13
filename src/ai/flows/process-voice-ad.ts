'use server';
/**
 * @fileOverview This file defines a Genkit flow for processing a voice note
 * into a structured real estate ad for WhatsApp.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ProcessVoiceAdInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      "A voice recording of property details, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:audio/webm;base64,<encoded_data>'."
    ),
});
export type ProcessVoiceAdInput = z.infer<typeof ProcessVoiceAdInputSchema>;

const ProcessVoiceAdOutputSchema = z.object({
  formattedAd: z.string().describe('The professionally formatted WhatsApp ad.'),
});
export type ProcessVoiceAdOutput = z.infer<typeof ProcessVoiceAdOutputSchema>;

export async function processVoiceAd(input: ProcessVoiceAdInput): Promise<ProcessVoiceAdOutput> {
  return processVoiceAdFlow(input);
}

const prompt = ai.definePrompt({
  name: 'processVoiceAdPrompt',
  input: { schema: ProcessVoiceAdInputSchema },
  output: { schema: ProcessVoiceAdOutputSchema },
  prompt: `You are an advanced real estate data parser for the Sri Lankan market. 
Listen to the user's spoken voice note provided in the audio attachment.

EXTRACT AND STRUCTURE:
Extract key details: Deal Type (Rent/Sale/Lease), Property Type, Location, Street/Landmark, Rooms, Washrooms, Price, Amenities, and Target Audience.

CRITICAL FORMATTING RULES:
1. **Title:** ALL CAPS with a red pin emoji. e.g., "ROOM FOR BOYS RENT IN WELLAWATTE 📍" or "HOUSE FOR SALE IN DEHIWALA 📍". 
   - Ensure the title includes the target audience if mentioned.
   
2. **Features:** Use the "📌" emoji for each distinct detail.
   - If a street or specific landmark is mentioned, format it as its own distinct line: "📌 {Street/Landmark}".
   - Combine rooms and washrooms on one "📌" line: "📌 {Rooms} Bedrooms | {Washrooms} Washrooms".
   - Each amenity or extra detail (like advance payment) gets its own "📌" line.

3. **Price:** Format cleanly on its own line, e.g., "Monthly 35,000/=" or "65 Lakh".

4. **Agent Fee:** If mentioned, add a line "📌 {Fee} agent fee applicable".

5. **Contact:** ALWAYS append a "More details 👇" section followed by the phone number "0764639100".

6. **OMISSION RULE:** If a piece of data is completely missing from the voice note, DO NOT include that line or bullet point at all. No placeholders, no blank lines.

Voice Note: {{media url=audioDataUri}}`,
});

const processVoiceAdFlow = ai.defineFlow(
  {
    name: 'processVoiceAdFlow',
    inputSchema: ProcessVoiceAdInputSchema,
    outputSchema: ProcessVoiceAdOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
