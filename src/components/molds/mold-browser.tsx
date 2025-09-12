'use client';

import { useState, useMemo } from 'react';
import MoldCard from './mold-card';
import type { Mold, Category } from '@/lib/types';
import { Search } from 'lucide-react';

type MoldBrowserProps = {
  molds: Mold[];
  categories: Category[];
};

export default function MoldBrowser({ molds, categories }: MoldBrowserProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredMolds = useMemo(() => {
    return molds.filter((mold) =>
      mold.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [molds, searchTerm]);

  return (
    <div>
      {filteredMolds.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMolds.map((mold) => (
            <MoldCard key={mold.id} mold={mold} />
          ))}
        </div>
      ) : (
        <div className="mt-16 flex flex-col items-center justify-center text-center">
            <div className="rounded-full border bg-secondary p-4">
                <Search className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="mt-6 text-2xl font-semibold">Nenhum molde encontrado</h2>
            <p className="mt-2 text-muted-foreground">Tente ajustar sua busca.</p>
        </div>
      )}
    </div>
  );
}
