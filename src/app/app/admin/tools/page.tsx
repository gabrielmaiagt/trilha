'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Tag, UserPlus } from 'lucide-react';
import { manageUserTags, ManageUserTagsInput, ManageUserTagsInputSchema } from '@/ai/flows/intelligent-tagging-tool';
import { useUser } from '@/firebase';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"


export default function AdminToolsPage() {
    const { toast } = useToast();
    const { user } = useUser();

    const form = useForm<ManageUserTagsInput>({
        resolver: zodResolver(ManageUserTagsInputSchema),
        defaultValues: {
            uid: '',
            tag: 'admin',
            action: 'add',
        },
    });

    const { isSubmitting } = form.formState;

    const onSubmit = async (data: ManageUserTagsInput) => {
        try {
            const result = await manageUserTags(data);
            if (result.success) {
                toast({
                    title: 'Sucesso!',
                    description: result.message,
                });
                form.reset({ ...form.getValues(), uid: '' });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Erro',
                    description: result.message,
                });
            }
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Erro Inesperado',
                description: 'Ocorreu um erro ao processar a solicitação.',
            });
        }
    };

    return (
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight">Ferramentas de Admin</h1>
                <p className="text-muted-foreground mt-1">Gerencie permissões e outras configurações avançadas.</p>
            </div>
            
            {user && (
                 <Alert className="mb-8 bg-card/80 border-border">
                    <UserPlus className="h-4 w-4" />
                    <AlertTitle>Seu UID de Usuário</AlertTitle>
                    <AlertDescription>
                       Para se promover a administrador, copie seu UID abaixo e use na ferramenta.
                       <pre className="text-sm bg-muted text-muted-foreground p-2 rounded-md mt-2 font-mono">{user.uid}</pre>
                    </AlertDescription>
                </Alert>
            )}

            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <CardTitle>Gerenciador de Tags de Usuário</CardTitle>
                    <CardDescription>Adicione ou remova claims (tags) de um usuário para gerenciar permissões, como a de administrador.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <FormField
                                control={form.control}
                                name="uid"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label htmlFor="uid">UID do Usuário</Label>
                                        <FormControl>
                                            <Input id="uid" placeholder="Insira o UID do usuário" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                             <FormField
                                control={form.control}
                                name="tag"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label>Tag (Permissão)</Label>
                                        <Select onValueChange={field.onChange} defaultValue={field.value} disabled>
                                             <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                             </FormControl>
                                             <SelectContent>
                                                <SelectItem value="admin">admin</SelectItem>
                                             </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                             />

                            <FormField
                                control={form.control}
                                name="action"
                                render={({ field }) => (
                                     <FormItem>
                                        <Label>Ação</Label>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="add">Adicionar</SelectItem>
                                                <SelectItem value="remove">Remover</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                <Tag className="mr-2 h-4 w-4" />
                                {isSubmitting ? 'Processando...' : 'Executar Ação'}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </main>
    );
}
