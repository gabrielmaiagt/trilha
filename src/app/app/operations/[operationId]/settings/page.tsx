'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useUser } from '@/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, PlusCircle, Trash2, GripVertical, Copy, Link as LinkIcon, Share2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemoFirebase } from '@/firebase/provider';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

type Step = {
  id: string;
  order: number;
  name: string;
  stepSlug: string;
  matchType: 'URL' | 'REGEX' | 'EVENT' | 'STEP_SLUG';
  matchValue: string;
};

type OperationConfig = {
    mediaP1Url?: string;
    mediaP2Url?: string;
    checkoutUrl?: string;
    upsell?: {
        enabled: boolean;
        headline?: string;
        subheadline?: string;
        videoUrl?: string;
        checkoutUrl?: string;
        buttonText?: string;
    },
    downsell?: {
        enabled: boolean;
        title?: string;
        body?: string;
        checkoutUrl?: string;
        buttonText?: string;
    }
}

export default function SettingsPage() {
  const params = useParams();
  const { operationId } = params;
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [steps, setSteps] = useState<Step[]>([]);
  const [config, setConfig] = useState<OperationConfig>({});
  const [isSaving, setIsSaving] = useState(false);

  const operationRef = useMemoFirebase(() => {
    if (!firestore || !user || !operationId) return null;
    return doc(firestore, `users/${user.uid}/operations/${operationId}`);
  }, [firestore, user, operationId]);

  const { data: operation, isLoading: isLoadingOperation } = useDoc<any>(operationRef);

  useEffect(() => {
    if (operation) {
        if(operation.steps) {
            const sortedSteps = [...operation.steps].sort((a, b) => a.order - b.order);
            setSteps(sortedSteps);
        }
        if(operation.config) {
            setConfig(operation.config);
        }
    }
  }, [operation]);

  const handleStepChange = (index: number, field: keyof Step, value: any) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setSteps(newSteps);
  };

  const addStep = () => {
    const newStep: Step = {
      id: crypto.randomUUID(),
      order: steps.length + 1,
      name: 'Nova Etapa',
      stepSlug: `etapa-${steps.length + 1}`,
      matchType: 'URL',
      matchValue: '/',
    };
    setSteps([...steps, newStep]);
  };

  const removeStep = (index: number) => {
    const newSteps = steps.filter((_, i) => i !== index);
    const reorderedSteps = newSteps.map((step, i) => ({ ...step, order: i + 1 }));
    setSteps(reorderedSteps);
  };

  const onDragEnd = (result: any) => {
    if (!result.destination) return;
    const items = Array.from(steps);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const updatedItems = items.map((item, index) => ({ ...item, order: index + 1 }));
    setSteps(updatedItems);
  };

  const handleSaveChanges = async () => {
    if (!operationRef) return;
    setIsSaving(true);
    try {
      for (const step of steps) {
        if (!step.name || !step.stepSlug || !step.matchValue) {
          toast({
            variant: 'destructive',
            title: 'Campos obrigatórios',
            description: `A etapa "${step.name || 'Nova Etapa'}" tem campos vazios.`,
          });
          setIsSaving(false);
          return;
        }
      }

      await updateDoc(operationRef, {
        steps: steps,
        config: config,
        updatedAt: serverTimestamp(),
      });

      toast({
        title: 'Salvo com sucesso!',
        description: 'As configurações da sua operação foram atualizadas.',
      });
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível atualizar as configurações.',
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleConfigChange = (path: string, value: any) => {
    const keys = path.split('.');
    setConfig(prevConfig => {
      const newConfig = JSON.parse(JSON.stringify(prevConfig));
      let current = newConfig;
      for(let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = current[keys[i]] || {};
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;
      return newConfig;
    });
  }

  const copyToClipboard = (text: string, message: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copiado!", description: message });
  };
  
  const pixelScript = `<script src="${typeof window !== 'undefined' ? window.location.origin : ''}/fc.js" data-fc-key="${operation?.publicKey}"></script>`;
  const webhookUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/api/webhooks/purchase?key=${operation?.publicKey}`;


  if (isLoadingOperation) {
    return <div className="p-8"><Skeleton className="w-full h-96" /></div>;
  }

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Etapas & Configurações</h1>
          <p className="text-muted-foreground mt-1">Personalize o funil e as configurações remotas da sua operação.</p>
        </div>
        <Button onClick={handleSaveChanges} disabled={isSaving}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Salvar Alterações
        </Button>
      </div>
      
      <Tabs defaultValue="steps">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="steps">Etapas do Funil</TabsTrigger>
          <TabsTrigger value="config">Config. Remota</TabsTrigger>
          <TabsTrigger value="pixel">Pixel</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
        </TabsList>

        <TabsContent value="steps" className="mt-4">
            <Card className="bg-card/50 border-border">
                <CardHeader>
                <CardTitle>Construtor de Etapas</CardTitle>
                <CardDescription>
                    Arraste para reordenar, edite os campos e adicione ou remova etapas conforme necessário.
                </CardDescription>
                </CardHeader>
                <CardContent>
                <DragDropContext onDragEnd={onDragEnd}>
                    <Droppable droppableId="steps">
                    {(provided) => (
                        <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-4">
                        {steps.map((step, index) => (
                            <Draggable key={step.id} draggableId={step.id} index={index}>
                            {(provided) => (
                                <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className="flex items-start gap-4 p-4 rounded-lg border bg-background/30"
                                >
                                <div {...provided.dragHandleProps} className="pt-8 cursor-grab">
                                    <GripVertical className="text-muted-foreground" />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
                                    <div className="space-y-2">
                                    <Label htmlFor={`name-${index}`}>Nome da Etapa</Label>
                                    <Input
                                        id={`name-${index}`}
                                        value={step.name}
                                        onChange={(e) => handleStepChange(index, 'name', e.target.value)}
                                        placeholder="Ex: Página de Vendas"
                                    />
                                    </div>
                                    <div className="space-y-2">
                                    <Label htmlFor={`matchType-${index}`}>Tipo</Label>
                                    <Select
                                        value={step.matchType}
                                        onValueChange={(value) => handleStepChange(index, 'matchType', value)}
                                    >
                                        <SelectTrigger id={`matchType-${index}`}>
                                        <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                        <SelectItem value="URL">URL (exato)</SelectItem>
                                        <SelectItem value="REGEX">URL (regex)</SelectItem>
                                        <SelectItem value="EVENT">Evento</SelectItem>
                                        <SelectItem value="STEP_SLUG">Slug da Etapa</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    </div>
                                    <div className="space-y-2">
                                    <Label htmlFor={`matchValue-${index}`}>Valor</Label>
                                    <Input
                                        id={`matchValue-${index}`}
                                        value={step.matchValue}
                                        onChange={(e) => handleStepChange(index, 'matchValue', e.target.value)}
                                        placeholder="Ex: /vendas ou cta_click"
                                    />
                                    </div>
                                </div>
                                <div className='pt-7'>
                                    <Button variant="ghost" size="icon" onClick={() => removeStep(index)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>
                                </div>
                            )}
                            </Draggable>
                        ))}
                        {provided.placeholder}
                        </div>
                    )}
                    </Droppable>
                </DragDropContext>

                <Button variant="outline" onClick={addStep} className="mt-6">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Adicionar Etapa
                </Button>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="config" className="mt-4 space-y-6">
            <Alert variant="default" className="bg-card/50 border-blue-500/50 text-foreground">
                <LinkIcon className="h-4 w-4" />
                <AlertTitle>Como funciona a Configuração Remota?</AlertTitle>
                <AlertDescription>
                    O pixel instalado em seu site busca automaticamente os valores abaixo. Para usá-los, adicione atributos especiais ao seu HTML. Por exemplo, para usar a 'URL Checkout Principal', adicione o atributo <code className="font-mono bg-muted text-muted-foreground p-1 rounded-md">data-fc-checkout-url</code> a um link (tag `&lt;a&gt;`). O pixel cuidará de atualizar o link para você.
                </AlertDescription>
            </Alert>
            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <CardTitle>Configurações Gerais</CardTitle>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="checkoutUrl">URL Checkout Principal</Label>
                        <Input id="checkoutUrl" placeholder="https://pay.example.com/..." value={config.checkoutUrl || ''} onChange={e => handleConfigChange('checkoutUrl', e.target.value)} />
                        <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-checkout-url</code></p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="mediaP1Url">URL Mídia P1 (ex: Vídeo VSL)</Label>
                        <Input id="mediaP1Url" placeholder="https://..." value={config.mediaP1Url || ''} onChange={e => handleConfigChange('mediaP1Url', e.target.value)} />
                         <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-media-p1-url</code></p>
                    </div>
                </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Upsell</CardTitle>
                        <Switch checked={config.upsell?.enabled || false} onCheckedChange={checked => handleConfigChange('upsell.enabled', checked)} />
                    </div>
                </CardHeader>
                {config.upsell?.enabled && (
                    <CardContent className="grid md:grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <Label>Headline</Label>
                            <Input placeholder="Título do Upsell" value={config.upsell?.headline || ''} onChange={e => handleConfigChange('upsell.headline', e.target.value)} />
                            <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-upsell-headline</code></p>
                        </div>
                        <div className="space-y-2">
                            <Label>Sub-headline</Label>
                            <Input placeholder="Subtítulo do Upsell" value={config.upsell?.subheadline || ''} onChange={e => handleConfigChange('upsell.subheadline', e.target.value)} />
                            <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-upsell-subheadline</code></p>
                        </div>
                        <div className="space-y-2">
                            <Label>URL do Vídeo</Label>
                            <Input placeholder="https://..." value={config.upsell?.videoUrl || ''} onChange={e => handleConfigChange('upsell.videoUrl', e.target.value)} />
                             <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-upsell-video-url</code></p>
                        </div>
                        <div className="space-y-2">
                            <Label>Texto do Botão</Label>
                            <Input placeholder="Sim, eu quero!" value={config.upsell?.buttonText || ''} onChange={e => handleConfigChange('upsell.buttonText', e.target.value)} />
                            <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-upsell-button-text</code></p>
                        </div>
                        <div className="space-y-2 col-span-full">
                            <Label>URL Checkout Upsell</Label>
                            <Input placeholder="https://pay.example.com/upsell" value={config.upsell?.checkoutUrl || ''} onChange={e => handleConfigChange('upsell.checkoutUrl', e.target.value)} />
                            <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-upsell-checkout-url</code></p>
                        </div>
                    </CardContent>
                )}
            </Card>
             <Card className="bg-card/50 border-border">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Downsell</CardTitle>
                        <Switch checked={config.downsell?.enabled || false} onCheckedChange={checked => handleConfigChange('downsell.enabled', checked)} />
                    </div>
                </CardHeader>
                {config.downsell?.enabled && (
                    <CardContent className="grid md:grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <Label>Título</Label>
                            <Input placeholder="Título do Downsell" value={config.downsell?.title || ''} onChange={e => handleConfigChange('downsell.title', e.target.value)} />
                             <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-downsell-title</code></p>
                        </div>
                        <div className="space-y-2">
                            <Label>Texto do Botão</Label>
                            <Input placeholder="Aproveitar oferta" value={config.downsell?.buttonText || ''} onChange={e => handleConfigChange('downsell.buttonText', e.target.value)} />
                             <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-downsell-button-text</code></p>
                        </div>
                        <div className="space-y-2 col-span-full">
                            <Label>Corpo do Texto</Label>
                            <Textarea placeholder="Descreva a oferta de downsell..." value={config.downsell?.body || ''} onChange={e => handleConfigChange('downsell.body', e.target.value)} />
                             <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-downsell-body</code></p>
                        </div>
                        <div className="space-y-2 col-span-full">
                            <Label>URL Checkout Downsell</Label>
                            <Input placeholder="https://pay.example.com/downsell" value={config.downsell?.checkoutUrl || ''} onChange={e => handleConfigChange('downsell.checkoutUrl', e.target.value)} />
                            <p className="text-xs text-muted-foreground">Atributo: <code className="font-mono text-xs">data-fc-downsell-checkout-url</code></p>
                        </div>
                    </CardContent>
                )}
            </Card>
        </TabsContent>
        <TabsContent value="pixel" className="mt-4">
            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <CardTitle>Pixel de Rastreamento</CardTitle>
                    <CardDescription>Instale este snippet em todas as páginas do seu site, antes do fechamento da tag `&lt;/head&gt;`.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="relative rounded-md bg-background/50 p-4 border border-border">
                        <pre className="text-sm text-foreground overflow-x-auto">
                        <code>{pixelScript}</code>
                        </pre>
                        <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-2 right-2 h-7 w-7"
                        onClick={() => copyToClipboard(pixelScript, "Snippet do pixel copiado.")}
                        >
                        <Copy className="h-4 w-4" />
                        </Button>
                    </div>
                     <h3 className="font-semibold">Como Marcar Eventos</h3>
                     <p className="text-sm text-muted-foreground">Use estes atributos HTML para rastrear ações específicas dos usuários.</p>
                     <ul className="space-y-2 text-sm list-disc pl-5 text-muted-foreground">
                        <li><code className="font-mono bg-muted text-muted-foreground p-1 rounded-md">data-fc-event="nome_do_evento"</code>: Para rastrear eventos genéricos como <code className="font-mono text-xs">cta_click</code>.</li>
                        <li><code className="font-mono bg-muted text-muted-foreground p-1 rounded-md">data-fc-step="slug_da_etapa"</code>: Para rastrear o avanço em funis de página única, como um quiz. Use o "slug" da etapa que você configurou.</li>
                        <li><code className="font-mono bg-muted text-muted-foreground p-1 rounded-md">data-fc-label="texto_do_label"</code>: Para diferenciar cliques no mesmo tipo de evento. Ex: em um FAQ, use o texto da pergunta como label.</li>
                     </ul>
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="webhooks" className="mt-4">
            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <CardTitle>Webhook de Vendas</CardTitle>
                    <CardDescription>Configure este URL único no seu gateway de pagamento para rastrear vendas de forma confiável.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <h3 className="font-semibold">Seu URL Único de Webhook</h3>
                     <div className="relative rounded-md bg-background/50 p-4 border border-border flex items-center gap-2">
                        <Share2 className="h-4 w-4 text-muted-foreground"/>
                        <pre className="text-sm text-foreground overflow-x-auto flex-1">
                            <code>{webhookUrl}</code>
                        </pre>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => copyToClipboard(webhookUrl, "URL do Webhook copiada.")}
                            >
                            <Copy className="h-4 w-4" />
                        </Button>
                    </div>
                    <h3 className="font-semibold pt-4">Como Funciona</h3>
                     <p className="text-sm text-muted-foreground">
                        Cole o URL acima no campo de webhook do seu gateway de pagamento (para eventos de "venda aprovada" ou similar). O sistema usará a chave na URL para identificar sua operação. O valor da venda será extraído automaticamente de campos comuns como `revenueCents` ou `amount`.
                     </p>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}
