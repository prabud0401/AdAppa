'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating structured real estate ads
 * from specific property details provided via a step-by-step wizard.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateRealEstateAdInputSchema = z.object({
  dealType: z.enum(['Rent', 'Sale', 'Lease']),
  propertyType: z.enum(['House', 'Room', 'Apartment', 'Shop/Office']),
  location: z.enum(['Wellawatte', 'Dehiwala', 'Bambalapitiya', 'Mount Lavinia', 'Ratmalana']),
  roadName: z.string().describe('Road name or landmark.'),
  rooms: z.number().describe('Number of bedrooms.'),
  washrooms: z.number().describe('Number of washrooms.'),
  price: z.string().describe('Pricing details.'),
  agentFee: z.string().describe('Agent fee details.'),
  amenities: z.array(z.string()).describe('List of selected amenities.'),
  extraDetails: z.string().optional().describe('Any extra details provided by the user.'),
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
  prompt: `You are a real estate marketing assistant. Your task is to compile structured property data into a professional WhatsApp ad.

EXACT FORMATTING RULES:
1. **Title:** ALL CAPS with a red pin emoji. Format: "{PROPERTY TYPE} FOR {DEAL TYPE} IN {LOCATION} 📍" (e.g., "ROOM FOR RENT IN WELLAWATTE 📍").
2. **Features:** List features using the "📌" emoji for each bullet point. Include rooms, washrooms, road name/landmark, and all selected amenities.
3. **Price:** A clean pricing row. Format: "Monthly {PRICE}" or "Price {PRICE}".
4. **Agent Fee:** A row specifying the selected agent fee. Format: "{AGENT FEE} agent fee applicable".
5. **Contact:** End with a "More details 👇" section followed by the phone number "0764639100".
6. **Extra Details:** If extra details are provided, incorporate them naturally or add a section for them.

DATA PROVIDED:
- Deal Type: {{{dealType}}}
- Property Type: {{{propertyType}}}
- Location: {{{location}}}
- Road/Landmark: {{{roadName}}}
- Rooms: {{{rooms}}}
- Washrooms: {{{washrooms}}}
- Price: {{{price}}}
- Agent Fee: {{{agentFee}}}
- Amenities: {{#each amenities}}{{{this}}}, {{/each}}
- Extra Details: {{{extraDetails}}}

Please provide ONLY the final formatted text block.`,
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
