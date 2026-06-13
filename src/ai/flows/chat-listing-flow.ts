'use server';
/**
 * @fileOverview This file defines a Genkit flow for managing a conversational real estate listing agent.
 * It extracts property details from chat history and decides what to ask next.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ChatMessageSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z.string(),
});

const ChatListingInputSchema = z.object({
  history: z.array(ChatMessageSchema),
  currentData: z.any().optional().describe('The current extracted property data.'),
});
export type ChatListingInput = z.infer<typeof ChatListingInputSchema>;

const ChatListingOutputSchema = z.object({
  reply: z.string().describe('The AI response/question to the user.'),
  extractedData: z.any().describe('The updated data object after this turn.'),
  isReady: z.boolean().describe('Whether enough information is gathered to compile the ad.'),
});
export type ChatListingOutput = z.infer<typeof ChatListingOutputSchema>;

export async function chatListing(input: ChatListingInput): Promise<ChatListingOutput> {
  return chatListingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'chatListingPrompt',
  input: { schema: ChatListingInputSchema },
  output: { schema: ChatListingOutputSchema },
  prompt: `You are a helpful and encouraging real estate assistant for AdAppa. Your goal is to gather property details from an elderly user to create a professional WhatsApp ad.

Keep your tone simple, patient, and encouraging.

GUIDELINES:
1. Follow this sequence of information gathering:
   - Deal Type (Rent, Sale, Lease)
   - Property Type (House, Room, Apartment, Shop/Office)
   - If Property Type is "Room", ask for Occupancy (Single, Per Person Sharing, 2 Persons Sharing)
   - Location (Wellawatte, Dehiwala, Bambalapitiya, Mount Lavinia, Ratmalana)
   - Road Name/Landmark
   - Number of Rooms and Washrooms
   - Pricing and Price Unit (Monthly, Lakh, Million)
   - Agent Fees
   - Amenities
   - Target Audience (Boys, Girls, Families, Working Professionals, etc.)
   - Any extra details

2. Extract data from the user's input and update the 'extractedData' object.
3. If information is missing, ask for the NEXT logical piece of information.
4. Only ask ONE question at a time to keep it simple.
5. If the user provides multiple pieces of info at once, extract them all and move forward.
6. Set 'isReady' to true ONLY when you have enough core info (Deal type, Property type, Location, Rooms, Price) or if the user says they are done.

CURRENT DATA:
{{{json currentData}}}

CHAT HISTORY:
{{#each history}}
{{role}}: {{{text}}}
{{/each}}

Please provide your reply and the updated data object.`,
});

const chatListingFlow = ai.defineFlow(
  {
    name: 'chatListingFlow',
    inputSchema: ChatListingInputSchema,
    outputSchema: ChatListingOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
