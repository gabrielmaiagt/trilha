'use server';

/**
 * @fileOverview An AI agent that suggests relevant tags for new mold entries.
 *
 * - suggestTags - A function that suggests tags for a given mold entry.
 * - SuggestTagsInput - The input type for the suggestTags function.
 * - SuggestTagsOutput - The return type for the suggestTags function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestTagsInputSchema = z.object({
  title: z.string().describe('The title of the mold.'),
  categoryId: z.string().describe('The category ID of the mold.'),
  difficulty: z.number().describe('The difficulty level of the mold (1-3).'),
  timeMin: z.number().describe('The estimated time in minutes to create the mold.'),
  existingTags: z.array(z.string()).optional().describe('Existing tags for similar molds.'),
});
export type SuggestTagsInput = z.infer<typeof SuggestTagsInputSchema>;

const SuggestTagsOutputSchema = z.object({
  suggestedTags: z.array(z.string()).describe('The suggested tags for the mold.'),
});
export type SuggestTagsOutput = z.infer<typeof SuggestTagsOutputSchema>;

export async function suggestTags(input: SuggestTagsInput): Promise<SuggestTagsOutput> {
  return suggestTagsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestTagsPrompt',
  input: {schema: SuggestTagsInputSchema},
  output: {schema: SuggestTagsOutputSchema},
  prompt: `You are an expert content categorizer for a digital mold library.

Given the following mold details, suggest relevant tags to categorize the mold. Consider existing tags for similar molds to maintain consistency, but also identify any unique characteristics that might warrant additional tags.

Mold Title: {{{title}}}
Category ID: {{{categoryId}}}
Difficulty: {{{difficulty}}}
Time (minutes): {{{timeMin}}}
Existing Tags: {{#if existingTags}}{{#each existingTags}}{{{this}}}, {{/each}}{{else}}None{{/if}}

Suggested Tags:`,
});

const suggestTagsFlow = ai.defineFlow(
  {
    name: 'suggestTagsFlow',
    inputSchema: SuggestTagsInputSchema,
    outputSchema: SuggestTagsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
