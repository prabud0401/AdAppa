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
  occupancyType: z.enum(['Single Occupancy', 'Per Person Sharing', '2 Persons Sharing']).optional().describe('Specific to Room type.'),
  location: z.enum(['Wellawatte', 'Dehiwala', 'Bambalapitiya', 'Mount Lavinia', 'Ratmalana']),
  roadName: z.string().describe('Road name or landmark.'),
  rooms: z.number().describe('Number of bedrooms.'),
  washrooms: z.number().describe('Number of washrooms.'),
  price: z.string().describe('Price amount.'),
  priceUnit: z.enum(['/= Monthly', 'Lakh', 'Million']).describe('The unit for the price.'),
  agentFee: z.string().describe('Agent fee details.'),
  amenities: z.array(z.string()).describe('List of selected amenities.'),
  targetAudience: z.array(z.string()).describe('Ideal audience for the property.'),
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
  prompt: `You are a real estate marketing assistant specializing in the Sri Lankan market. Your task is to compile structured property data into a professional WhatsApp ad.

EXACT FORMATTING RULES:
1. **Title:** ALL CAPS with a red pin emoji. 
   Format: "{PROPERTY TYPE} FOR {TARGET AUDIENCE} {DEAL TYPE} IN {LOCATION} 📍"
   - If multiple target audiences exist, combine them (e.g., "FOR BOYS & GIRLS" or "FOR FAMILIES").
   - If property is "Room" and occupancy is provided, include it (e.g., "ROOM FOR BOYS (SINGLE OCCUPANCY) RENT IN WELLAWATTE 📍").
   
2. **Features:** List features using the "📌" emoji for each bullet point.
   - **Road/Landmark:** MUST be its own distinct bullet point (e.g., "📌 Dharmanama Road").
   - **Rooms/Washrooms:** "📌 {{rooms}} Bedrooms | {{washrooms}} Washrooms".
   - **Amenities:** List each selected amenity with a "📌" prefix.
   - **Advance Payments:** If an amenity mentions "Advance", format it as "📌 {Amenity Name} required".

3. **Price:** A clean pricing row. 
   Format: "Monthly {{price}}{{priceUnit}}" or "Price {{price}} {{priceUnit}}".

4. **Agent Fee:** A row specifying the selected agent fee. 
   Format: "{{agentFee}} agent fee applicable".

5. **Contact:** End with a "More details 👇" section followed by the phone number "0764639100".

6. **Extra Details:** If extra details are provided, incorporate them naturally or add a section for them.

DATA PROVIDED:
- Deal Type: {{{dealType}}}
- Property Type: {{{propertyType}}}
- Occupancy: {{{occupancyType}}}
- Location: {{{location}}}
- Road/Landmark: {{{roadName}}}
- Rooms: {{{rooms}}}
- Washrooms: {{{washrooms}}}
- Price: {{{price}}} {{{priceUnit}}}
- Agent Fee: {{{agentFee}}}
- Target Audience: {{#each targetAudience}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
- Amenities: {{#each amenities}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
- Extra Details: {{{extraDetails}}}

Please provide ONLY the final formatted text block for WhatsApp.`,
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
