'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useUser } from '@/firebase';
import { doc, onSnapshot, DocumentData } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, ArrowRight, CheckCircle, Copy, Loader2, Rocket, Settings, BarChart3 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useMemoFirebase } from '@/firebase/provider';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

type Operation = {
    name: string;
    publicKey: string;
    pixelVerified?: boolean;
}

const steps = [
  { id: 1, name: 'Instalar Pixel' },
  { id: 2, name: 'Validar Instalação' },
  { id: 3, name: 'Concluir' },
];

const CodeSnippet = ({ content }: { content: string }) => {
    const { toast } = useToast();
    const handleCopy = () => {
      navigator.clipboard.writeText(content);
      toast({ title: 'Copiado!', description: 'O código foi copiado para a área de transferência.' });
    };
  
    return (
      <div className="relative rounded-md bg-background/50 p-4 border border-border mt-4">
        <pre className="text-sm text-foreground overflow-x-auto">
          <code>{content}</code>
        </pre>
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 h-7 w-7"
          onClick={handleCopy}
        >
          <Copy className="h-4 w-4" />
        </Button>
      </div>
    );
};

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isPixelWorking, setIsPixelWorking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  const router = useRouter();
  const params = useParams();
  const { operationId } = params;
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const operationRef = useMemoFirebase(() => {
    if (!firestore || !user || !operationId) return null;
    return doc(firestore, `users/${user.uid}/operations/${operationId as string}`);
  }, [firestore, user, operationId]);

  const { data: operation, isLoading: isLoadingOperation } = useDoc<Operation>(operationRef);

  useEffect(() => {
    if (operation?.pixelVerified) {
      setIsPixelWorking(true);
      setCurrentStep(3);
    }
  }, [operation]);

  const startListening = useCallback(() => {
    if (!operationRef || isListening) return;
    
    setIsListening(true);
    const unsubscribe = onSnapshot(operationRef, (docSnap) => {
        const data = docSnap.data() as DocumentData;
        if (data?.pixelVerified) {
            setIsPixelWorking(true);
            toast({
                title: 'Pixel Validado!',
                description: 'Recebemos o evento de teste com sucesso.',
                className: 'bg-green-600/20 border-green-500',
            });
            unsubscribe();
            setIsListening(false);
            setTimeout(() => setCurrentStep(3), 1000);
        }
    });

    toast({
        title: 'Aguardando evento...',
        description: 'Abra seu site com "?fc_test=1" no final da URL para validar.',
    });

    // Stop listening after some time to avoid leaks
    const timeoutId = setTimeout(() => {
        if (!isPixelWorking) {
            unsubscribe();
            setIsListening(false);
            if(document.visibilityState === 'visible'){
                toast({
                    variant: 'destructive',
                    title: 'Nenhum evento recebido',
                    description: 'Verifique a instalação do pixel e tente novamente.',
                });
            }
        }
    }, 60000); // 1 minute timeout

    return () => {
        unsubscribe();
        clearTimeout(timeoutId);
    }

  }, [operationRef, isListening, toast, isPixelWorking]);

  const progress = ((currentStep -1) / (steps.length - 1)) * 100;
  
  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, steps.length));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  const pixelScript = `<script src="${typeof window !== 'undefined' ? window.location.origin : ''}/fc.js" data-fc-key="${operation?.publicKey}"></script>`;
  
  const nextScript = `import Script from 'next/script'

<Script 
  src="${typeof window !== 'undefined' ? window.location.origin : ''}/fc.js"
  data-fc-key="${operation?.publicKey}"
  strategy="afterInteractive"
/>`;


  if(isLoadingOperation || !operation) {
    return (
        <main className="flex-1 p-4 sm:p-6 lg:p-8 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
    );
  }

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Onboarding: {operation.name}</h1>
          <p className="text-muted-foreground mt-1">Siga os passos para configurar seu funil.</p>
        </div>
        
        <div className="mb-8">
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between mt-2 text-sm text-muted-foreground">
            {steps.map(step => (
              <div key={step.id} className={`flex items-center gap-2 ${step.id <= currentStep ? 'text-foreground font-medium' : ''}`}>
                {step.id < currentStep || isPixelWorking ? <CheckCircle className="h-4 w-4 text-green-500"/> : <div className={`w-4 h-4 rounded-full border-2 ${step.id === currentStep ? 'border-primary' : 'border-border'}`} />}
                {step.name}
              </div>
            ))}
          </div>
        </div>

        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-xl">{steps[currentStep - 1].name}</CardTitle>
          </CardHeader>
          <CardContent>
            {currentStep === 1 && (
              <div>
                <p className="text-muted-foreground mb-4">
                  1. Copie o código abaixo.
                </p>
                <CodeSnippet content={pixelScript} />

                <p className="text-muted-foreground mt-6 mb-4">
                  2. Cole o código no seu site. Se não souber como, veja as instruções abaixo.
                </p>

                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="item-1">
                    <AccordionTrigger>Como instalar em HTML, WordPress, ou outras plataformas?</AccordionTrigger>
                    <AccordionContent>
                      <p className="text-sm text-muted-foreground">
                        Cole o snippet de código que você copiou o mais alto possível dentro da tag `&lt;head&gt;` do seu site. Ele deve estar presente em todas as páginas que você deseja rastrear.
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="item-2">
                    <AccordionTrigger>Como instalar em um site Next.js?</AccordionTrigger>
                    <AccordionContent>
                       <p className="text-sm text-muted-foreground mb-2">
                        Use o componente `Script` do Next.js no seu arquivo de layout principal (geralmente `src/app/layout.tsx`).
                       </p>
                       <CodeSnippet content={nextScript} />
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="item-3">
                    <AccordionTrigger>Como instalar usando o Google Tag Manager (GTM)?</AccordionTrigger>
                    <AccordionContent>
                      <p className="text-sm text-muted-foreground">
                        No GTM, crie uma nova Tag do tipo "HTML Personalizado". Cole o snippet de código que você copiou no campo de HTML. Configure o acionador (Trigger) para "Todas as Páginas" (All Pages). Salve e publique.
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            )}
            {currentStep === 2 && (
              <div className="flex flex-col items-center justify-center text-center p-8">
                <p className="text-muted-foreground mb-4">Para validar, abra seu site em uma nova aba e adicione <code className="bg-muted text-muted-foreground font-mono p-1 rounded-md">?fc_test=1</code> ao final da URL. Depois, clique no botão abaixo.</p>
                {isPixelWorking ? (
                    <div className="flex flex-col items-center text-green-500">
                        <CheckCircle className="w-16 h-16 mb-4" />
                        <h3 className="text-lg font-semibold">Pixel validado com sucesso!</h3>
                    </div>
                ) : (
                    <Button onClick={startListening} disabled={isListening}>
                        {isListening && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isListening ? 'Aguardando evento...' : 'Validar Instalação'}
                    </Button>
                )}
              </div>
            )}
            {currentStep === 3 && (
              <div className="flex flex-col items-center justify-center text-center p-8">
                <Rocket className="w-16 h-16 text-primary mb-4" />
                <h2 className="text-2xl font-bold mb-2">Tudo pronto!</h2>
                <p className="text-muted-foreground max-w-md mb-6">Sua operação está configurada e pronta para receber dados. Agora você pode ir para o dashboard ou personalizar as etapas do seu funil.</p>
                <div className="flex gap-4">
                  <Button variant="outline" asChild>
                    <Link href={`/app/operations/${operationId}/settings`}>
                      <Settings className="mr-2 h-4 w-4"/>
                      Personalizar Etapas
                    </Link>
                  </Button>
                  <Button asChild>
                    <Link href={`/app/operations/${operationId}`}>
                      <BarChart3 className="mr-2 h-4 w-4"/>
                      Ir para o Dashboard
                    </Link>
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        <div className="flex justify-between mt-8">
          <Button variant="outline" onClick={prevStep} disabled={currentStep === 1}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Anterior
          </Button>
          <Button onClick={nextStep} disabled={currentStep === steps.length || (currentStep === 2 && !isPixelWorking)}>
            Próximo
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </main>
  );
}
