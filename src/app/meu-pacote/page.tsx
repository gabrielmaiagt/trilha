'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Download, Package, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Mold } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const STORAGE_KEY = 'tricotin-package';

export default function MeuPacotePage() {
  const [packageItems, setPackageItems] = useState<Mold[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    setPackageItems(items);
  }, []);

  const removeItem = (moldId: string) => {
    const newItems = packageItems.filter((item) => item.id !== moldId);
    setPackageItems(newItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    const removedItem = packageItems.find(item => item.id === moldId);
    if(removedItem) {
        toast({ title: 'Removido do pacote', description: `"${removedItem.title}" foi removido.` });
    }
  };
  
  const clearPackage = () => {
    setPackageItems([]);
    localStorage.removeItem(STORAGE_KEY);
    toast({ title: 'Pacote esvaziado!', description: 'Todos os moldes foram removidos do seu pacote.' });
  }

  return (
    <div className="container max-w-5xl py-8">
      <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
            Meu Pacote
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            {packageItems.length > 0
              ? `Você adicionou ${packageItems.length} molde(s) para baixar em lote.`
              : 'Adicione moldes para baixá-los todos de uma vez.'}
          </p>
        </div>
        {packageItems.length > 0 && (
          <Button asChild size="lg">
            <a href="/packs/base100.zip" download>
              <Download className="mr-2 h-4 w-4" />
              Baixar tudo (.zip)
            </a>
          </Button>
        )}
      </div>

      {packageItems.length > 0 ? (
        <div className="mt-8 space-y-4">
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={clearPackage}>
              <Trash className="mr-2 h-4 w-4"/>
              Esvaziar pacote
            </Button>
          </div>
          <Card>
            <ul className="divide-y">
              {packageItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <Image
                      src={item.previewUrl}
                      alt={item.title}
                      width={64}
                      height={48}
                      className="rounded-md object-cover aspect-[4/3]"
                      data-ai-hint="illustration drawing"
                    />
                    <div>
                      <Link href={`/molds/${item.id}`} className="font-semibold hover:underline">
                        {item.title}
                      </Link>
                      <div className="text-sm text-muted-foreground">{item.timeMin} min</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)}>
                    <Trash className="h-4 w-4 text-destructive" />
                    <span className="sr-only">Remover</span>
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : (
        <div className="mt-16 flex flex-col items-center justify-center text-center">
            <div className="rounded-full border bg-secondary p-6">
                <Package className="h-16 w-16 text-muted-foreground" />
            </div>
            <h2 className="mt-6 text-2xl font-semibold">Seu pacote está vazio</h2>
            <p className="mt-2 text-muted-foreground">Navegue pelos moldes e clique em "Adicionar ao lote" para começar.</p>
            <Button asChild className="mt-6">
                <Link href="/">Ver todos os moldes</Link>
            </Button>
        </div>
      )}
    </div>
  );
}
