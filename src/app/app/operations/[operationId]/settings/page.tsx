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
import { Loader2, PlusCircle, Trash2, GripVertical } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useMemoFirebase } from '@/firebase/provider';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

type Step = {
  id: string;
  order: number;
  name: string;
  stepSlug: string;
  matchType: 'URL' | 'REGEX' | 'EVENT' | 'STEP_SLUG';
  matchValue: string;
};

export default function SettingsPage() {
  const params = useParams();
  const { operationId } = params;
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [steps, setSteps] = useState<Step[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const operationRef = useMemoFirebase(() => {
    if (!firestore || !user || !operationId) return null;
    return doc(firestore, `users/${user.uid}/operations/${operationId}`);
  }, [firestore, user, operationId]);

  const { data: operation, isLoading: isLoadingOperation } = useDoc<any>(operationRef);

  useEffect(() => {
    if (operation?.steps) {
      const sortedSteps = [...operation.steps].sort((a, b) => a.order - b.order);
      setSteps(sortedSteps);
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
      // Basic validation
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
        updatedAt: serverTimestamp(),
      });

      toast({
        title: 'Salvo com sucesso!',
        description: 'As etapas do seu funil foram atualizadas.',
      });
    } catch (error) {
      console.error('Erro ao salvar etapas:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível atualizar as etapas do funil.',
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  if (isLoadingOperation) {
    return <div className="p-8"><Skeleton className="w-full h-96" /></div>;
  }

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Etapas do Funil</h1>
          <p className="text-muted-foreground mt-1">Personalize as etapas de conversão do seu funil.</p>
        </div>
        <Button onClick={handleSaveChanges} disabled={isSaving}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Salvar Alterações
        </Button>
      </div>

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
    </main>
  );
}
