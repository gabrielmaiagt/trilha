'use client';

import { useState } from "react";
import { useForm, useFormState } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { handleSuggestTags } from "@/app/admin/tagger/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Wand2, Loader2, Tag } from "lucide-react";
import type { Category } from "@/lib/types";

const formSchema = z.object({
  title: z.string().min(3, "O título é obrigatório."),
  categoryId: z.string().min(1, "A categoria é obrigatória."),
  difficulty: z.coerce.number().min(1).max(3),
  timeMin: z.coerce.number().min(1, "O tempo é obrigatório."),
});

type TaggerFormProps = {
  categories: Category[];
  existingTags: string[];
};

export default function TaggerForm({ categories, existingTags }: TaggerFormProps) {
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      categoryId: "",
      difficulty: 1,
      timeMin: 30,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setSuggestedTags([]);

    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      formData.append(key, String(value));
    });
    existingTags.forEach(tag => formData.append('existingTags', tag));

    const result = await handleSuggestTags(formData);

    if (result.suggestedTags) {
      setSuggestedTags(result.suggestedTags);
    }
    setIsSubmitting(false);
  }

  return (
    <Card className="mt-8">
      <CardContent className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título do Molde</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Raposa Minimalista" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoria</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma categoria" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dificuldade</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={String(field.value)}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="1">1 - Iniciante</SelectItem>
                            <SelectItem value="2">2 - Intermediário</SelectItem>
                            <SelectItem value="3">3 - Avançado</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="timeMin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tempo (minutos)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="mr-2 h-4 w-4" />
              )}
              Sugerir Tags
            </Button>
          </form>
        </Form>
        {suggestedTags.length > 0 && (
          <div className="mt-8 space-y-4 rounded-lg border bg-secondary/50 p-4">
            <h3 className="font-semibold flex items-center gap-2"><Tag className="h-4 w-4"/> Tags Sugeridas:</h3>
            <div className="flex flex-wrap gap-2">
              {suggestedTags.map((tag) => (
                <Badge key={tag} variant="default" className="text-base px-3 py-1 bg-primary/20 text-primary-foreground border-primary/50 hover:bg-primary/30">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
