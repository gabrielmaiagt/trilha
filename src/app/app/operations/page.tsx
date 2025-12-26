'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useUser } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc, setDoc } from 'firebase/firestore';
import { PlusCircle, Loader2, LayoutTemplate, Link as LinkIcon, Settings, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useMemoFirebase } from '@/firebase/provider';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { toast } from '@/hooks/use-toast';

const operationSchema = z.object({
  name: z.string().min(1, 'O nome é obrigatório.'),
  domain: z.string().min(1, 'O domínio é obrigatório.').url('Insira uma URL válida (ex: https://meusite.com).'),
  template: z.string().min(1, 'Selecione um template.'),
});

type OperationFormValues = z.infer<typeof operationSchema>;

const templates = [
  { id: 'lp', name: 'LP (multi-página)' },
  { id: 'vsl', name: 'VSL (página única)' },
  { id: 'quiz', name: 'Quiz / Gamificado' },
  { id: 'multistep', name: 'Multi-step (mesma URL)' },
  { id: 'custom', name: 'Custom (do zero)' },
];

export default function OperationsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const operationsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, `users/${user.uid}/operations`);
  }, [firestore, user]);

  const { data: operations, isLoading } = useCollection<any>(operationsQuery);

  const form = useForm<OperationFormValues>({
    resolver: zodResolver(operationSchema),
    defaultValues: {
      name: '',
      domain: '',
      template: '',
    },
  });

  const {
    formState: { isSubmitting },
  } = form;

  const getTemplateSteps = (template: string) => {
    switch (template) {
      case 'lp':
        return [
          { id: crypto.randomUUID(), order: 1, name: 'Landing Page', stepSlug: 'lp', matchType: 'URL', matchValue: '/' },
          { id: crypto.randomUUID(), order: 2, name: 'Checkout', stepSlug: 'checkout', matchType: 'URL', matchValue: '/checkout' },
          { id: crypto.randomUUID(), order: 3, name: 'Obrigado', stepSlug: 'obrigado', matchType: 'URL', matchValue: '/obrigado' },
        ];
      case 'vsl':
        return [
          { id: crypto.randomUUID(), order: 1, name: 'VSL', stepSlug: 'vsl', matchType: 'URL', matchValue: '/' },
          { id: crypto.randomUUID(), order: 2, name: 'CTA Click', stepSlug: 'cta', matchType: 'EVENT', matchValue: 'cta_click' },
          { id: crypto.randomUUID(), order: 3, name: 'Purchase', stepSlug: 'purchase', matchType: 'EVENT', matchValue: 'purchase' },
        ];
      case 'quiz':
        return [
            { id: crypto.randomUUID(), order: 1, name: 'Visita Quiz', stepSlug: 'quiz-start', matchType: 'URL', matchValue: '/quiz' },
            { id: crypto.randomUUID(), order: 2, name: 'Pergunta 1', stepSlug: 'q1', matchType: 'STEP_SLUG', matchValue: 'q1' },
            { id: crypto.randomUUID(), order: 3, name: 'Pergunta 2', stepSlug: 'q2', matchType: 'STEP_SLUG', matchValue: 'q2' },
            { id: crypto.randomUUID(), order: 4, name: 'Resultado', stepSlug: 'result', matchType: 'STEP_SLUG', matchValue: 'result' },
            { id: crypto.randomUUID(), order: 5, name: 'Compra', stepSlug: 'purchase', matchType: 'EVENT', matchValue: 'purchase' },
        ];
      case 'multistep':
        return [
            { id: crypto.randomUUID(), order: 1, name: 'Formulário', stepSlug: 'form-start', matchType: 'URL', matchValue: '/form' },
            { id: crypto.randomUUID(), order: 2, name: 'Etapa 1', stepSlug: 's1', matchType: 'STEP_SLUG', matchValue: 's1' },
            { id: crypto.randomUUID(), order: 3, name: 'Etapa 2', stepSlug: 's2', matchType: 'STEP_SLUG', matchValue: 's2' },
            { id: crypto.randomUUID(), order: 4, name: 'Finalizado', stepSlug: 'done', matchType: 'STEP_SLUG', matchValue: 'done' },
        ];
      default:
        return [];
    }
  };


  const onSubmit: SubmitHandler<OperationFormValues> = async (values) => {
    if (!user || !firestore) return;

    try {
      const publicKey = `fc_pk_${crypto.randomUUID()}`;
      
      const operationCollection = collection(firestore, `users/${user.uid}/operations`);
      const newOperationRef = doc(operationCollection);
      const operationId = newOperationRef.id;

      const operationData = {
        operationId: operationId,
        ownerId: user.uid,
        name: values.name,
        domain: values.domain,
        template: values.template,
        timezone: 'America/Sao_Paulo',
        currency: 'BRL',
        publicKey: publicKey,
        steps: getTemplateSteps(values.template),
        config: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      
      setDocumentNonBlocking(newOperationRef, operationData, {});
      
      const publicKeyRef = doc(firestore, `publicKeys/${publicKey}`);
      setDocumentNonBlocking(publicKeyRef, {
        ownerId: user.uid,
        operationId: operationId,
        createdAt: serverTimestamp(),
      }, {});
      
      toast({
        title: "Operação criada com sucesso!",
        description: "Agora vamos configurar seu funil.",
      });

      setIsDialogOpen(false);
      form.reset();
      router.push(`/app/onboarding/${operationId}`);
    } catch (error) {
      console.error('Erro ao criar operação:', error);
      toast({
        variant: "destructive",
        title: "Erro ao criar operação",
        description: "Ocorreu um erro inesperado. Tente novamente.",
      });
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
             <Card key={i} className="bg-card/50 border-border shadow-lg flex flex-col">
               <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2 mt-2" />
               </CardHeader>
               <CardContent className="flex-grow">
                  <Skeleton className="h-4 w-1/4" />
               </CardContent>
               <CardFooter className="flex justify-end gap-2">
                  <Skeleton className="h-10 w-24" />
                  <Skeleton className="h-10 w-24" />
               </CardFooter>
             </Card>
          ))}
        </div>
      );
    }
  
    if (operations && operations.length > 0) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {operations.map((op) => (
            <Card key={op.id} className="bg-card/50 border-border shadow-lg flex flex-col hover:border-accent transition-all duration-200">
              <CardHeader>
                <CardTitle className="truncate text-xl">{op.name}</CardTitle>
                <CardDescription className="flex items-center gap-2 text-muted-foreground truncate">
                  <LinkIcon className="size-3" />
                  {op.domain}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                 <Badge variant="outline" className="flex items-center gap-2 w-fit">
                    <LayoutTemplate className="size-3" />
                    {templates.find(t => t.id === op.template)?.name || op.template}
                 </Badge>
              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" asChild>
                  <Link href={`/app/operations/${op.id}/settings`}>
                    <Settings className="mr-2 h-4 w-4" />
                    Configurar
                  </Link>
                </Button>
                <Button asChild className="bg-primary/90 hover:bg-primary text-primary-foreground">
                  <Link href={`/app/operations/${op.id}`}>
                    <BarChart3 className="mr-2 h-4 w-4" />
                    Dashboard
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      );
    }
  
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border h-96 bg-card/20">
        <LayoutTemplate className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold">Crie sua primeira operação</h2>
        <p className="text-muted-foreground mt-2 mb-6">Comece a rastrear um funil para ver suas métricas.</p>
        <DialogTrigger asChild>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Nova Operação
          </Button>
        </DialogTrigger>
      </div>
    );
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Operações</h1>
          {operations && operations.length > 0 && (
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Nova Operação
              </Button>
            </DialogTrigger>
          )}
        </div>
        
        {renderContent()}
      </main>

      <DialogContent className="sm:max-w-[525px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl">Criar nova operação</DialogTitle>
          <DialogDescription>
            Preencha os detalhes abaixo para começar a rastrear um novo funil.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Operação</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Lançamento Produto X" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="domain"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Domínio Principal</FormLabel>
                  <FormControl>
                    <Input placeholder="https://www.meusite.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="template"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Template do Funil</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o tipo de funil" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {templates.map((template) => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Criando...' : 'Criar e Continuar'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
