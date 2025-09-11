'use client';

import { useState, useEffect } from 'react';
import { Plus, Check, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Mold } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

type AddToBatchButtonProps = {
  mold: Mold;
};

const STORAGE_KEY = 'tricotin-package';

export default function AddToBatchButton({ mold }: AddToBatchButtonProps) {
  const [isInPackage, setIsInPackage] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // This check runs only on the client
    const items: Mold[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    setIsInPackage(items.some((item) => item.id === mold.id));
  }, [mold.id]);

  const togglePackage = () => {
    const items: Mold[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const isCurrentlyInPackage = items.some((item) => item.id === mold.id);

    let newItems: Mold[];
    if (isCurrentlyInPackage) {
      newItems = items.filter((item) => item.id !== mold.id);
      toast({ title: 'Removido do pacote', description: `"${mold.title}" foi removido do seu pacote.` });
    } else {
      newItems = [...items, mold];
      toast({ title: 'Adicionado ao pacote!', description: `"${mold.title}" foi adicionado ao seu pacote.` });
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    setIsInPackage(!isCurrentlyInPackage);
  };

  return (
    <Button variant="outline" onClick={togglePackage} className="w-full">
      {isInPackage ? (
        <>
          <Check className="mr-2 h-4 w-4 text-green-500" />
          Adicionado ao lote
        </>
      ) : (
        <>
          <Plus className="mr-2 h-4 w-4" />
          Adicionar ao lote (.zip)
        </>
      )}
    </Button>
  );
}
