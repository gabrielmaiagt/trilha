'use server';

import { suggestTags } from "@/ai/flows/intelligent-tagging-tool";
import { z } from "zod";

const formSchema = z.object({
    title: z.string().min(3, "O título é obrigatório."),
    categoryId: z.string().min(1, "A categoria é obrigatória."),
    difficulty: z.coerce.number().min(1).max(3),
    timeMin: z.coerce.number().min(1, "O tempo é obrigatório."),
    existingTags: z.array(z.string()).optional(),
});

export async function handleSuggestTags(formData: FormData) {
    const data = Object.fromEntries(formData);
    const parsed = formSchema.safeParse(data);

    if (!parsed.success) {
        return { error: "Dados inválidos." };
    }
    
    try {
        const result = await suggestTags(parsed.data);
        return { suggestedTags: result.suggestedTags };
    } catch (error) {
        console.error(error);
        return { error: "Falha ao sugerir tags." };
    }
}
