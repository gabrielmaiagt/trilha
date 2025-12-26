'use server';
/**
 * @fileOverview An intelligent tagging tool to manage user claims.
 *
 * - manageUserTags - A function to add or remove claims from a user.
 * - ManageUserTagsInput - The input type for the manageUserTags function.
 * - ManageUserTagsOutput - The return type for the manageUserTags function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getAuth } from 'firebase-admin/auth';
import { initializeAdminApp } from '@/firebase/admin';

export const ManageUserTagsInputSchema = z.object({
  uid: z.string().describe('The UID of the user to manage.'),
  tag: z.string().describe("The tag (claim) to add or remove. E.g., 'admin'"),
  action: z.enum(['add', 'remove']).describe('Whether to add or remove the tag.'),
});
export type ManageUserTagsInput = z.infer<typeof ManageUserTagsInputSchema>;

export const ManageUserTagsOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});
export type ManageUserTagsOutput = z.infer<typeof ManageUserTagsOutputSchema>;

export async function manageUserTags(input: ManageUserTagsInput): Promise<ManageUserTagsOutput> {
  return manageUserTagsFlow(input);
}

const manageUserTagsFlow = ai.defineFlow(
  {
    name: 'manageUserTagsFlow',
    inputSchema: ManageUserTagsInputSchema,
    outputSchema: ManageUserTagsOutputSchema,
  },
  async (input) => {
    try {
      initializeAdminApp();
      const auth = getAuth();

      const { uid, tag, action } = input;

      const user = await auth.getUser(uid);
      const currentClaims = user.customClaims || {};

      let updatedClaims: Record<string, any>;

      if (action === 'add') {
        if (currentClaims[tag]) {
          return { success: false, message: `O usuário já possui a tag '${tag}'.` };
        }
        updatedClaims = { ...currentClaims, [tag]: true };
      } else { // remove
        if (!currentClaims[tag]) {
          return { success: false, message: `O usuário não possui a tag '${tag}'.` };
        }
        const { [tag]: removed, ...rest } = currentClaims;
        updatedClaims = rest;
      }

      await auth.setCustomUserClaims(uid, updatedClaims);

      return {
        success: true,
        message: `Tag '${tag}' foi ${action === 'add' ? 'adicionada' : 'removida'} com sucesso para o usuário ${uid}.`,
      };

    } catch (error: any) {
      console.error("Error in manageUserTagsFlow:", error);
      let message = 'Ocorreu um erro desconhecido.';
      if (error.code === 'auth/user-not-found') {
        message = 'Usuário não encontrado com o UID fornecido.';
      }
      return { success: false, message };
    }
  }
);
