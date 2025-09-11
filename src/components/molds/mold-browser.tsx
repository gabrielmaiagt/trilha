'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import MoldCard from './mold-card';
import type { Mold, Category } from '@/lib/types';
import { Search, X } from 'lucide-react';

type MoldBrowserProps = {
  molds: Mold[];
  categories: Category[];
};

const difficultyOptions = [
  { value: '1', label: 'Iniciante' },
  { value: '2', label: 'Intermediário' },
  { value: '3', label: 'Avançado' },
];

const timeOptions = [
  { value: '15', label: '< 15 min' },
  { value: '30', label: '< 30 min' },
  { value: '60', label: '< 60 min' },
];

export default function MoldBrowser({ molds, categories }: MoldBrowserProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState('recent');
  
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory(null);
    setSelectedDifficulty(null);
    setSelectedTime(null);
  }

  const filteredAndSortedMolds = useMemo(() => {
    let filtered = molds.filter((mold) => {
      const searchMatch =
        searchTerm === '' ||
        mold.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        mold.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      const categoryMatch = !selectedCategory || mold.categoryId === selectedCategory;
      const difficultyMatch = !selectedDifficulty || mold.difficulty.toString() === selectedDifficulty;
      const timeMatch = !selectedTime || mold.timeMin <= parseInt(selectedTime);
      return searchMatch && categoryMatch && difficultyMatch && timeMatch;
    });

    switch (sortOrder) {
      case 'az':
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'time':
        filtered.sort((a, b) => a.timeMin - b.timeMin);
        break;
      case 'recent':
      default:
        // Assuming the initial `molds` array is sorted by most recent
        break;
    }

    return filtered;
  }, [molds, searchTerm, selectedCategory, selectedDifficulty, selectedTime, sortOrder]);

  const activeFilterCount = [searchTerm, selectedCategory, selectedDifficulty, selectedTime].filter(Boolean).length;

  return (
    <div className="container max-w-5xl py-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl text-center">
          Seus moldes prontos para imprimir
        </h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por nome ou tema..."
            className="pl-10 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Select onValueChange={setSelectedCategory} value={selectedCategory || ''}>
                <SelectTrigger><SelectValue placeholder="Tema" /></SelectTrigger>
                <SelectContent>
                    {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                </SelectContent>
            </Select>
            <Select onValueChange={setSelectedDifficulty} value={selectedDifficulty || ''}>
                <SelectTrigger><SelectValue placeholder="Dificuldade" /></SelectTrigger>
                <SelectContent>
                    {difficultyOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                </SelectContent>
            </Select>
            <Select onValueChange={setSelectedTime} value={selectedTime || ''}>
                <SelectTrigger><SelectValue placeholder="Tempo" /></SelectTrigger>
                <SelectContent>
                    {timeOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                </SelectContent>
            </Select>
            <Select onValueChange={setSortOrder} defaultValue="recent">
                <SelectTrigger><SelectValue placeholder="Ordenar por" /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="recent">Mais recentes</SelectItem>
                    <SelectItem value="az">A–Z</SelectItem>
                    <SelectItem value="time">Tempo</SelectItem>
                </SelectContent>
            </Select>
        </div>
        
        {activeFilterCount > 0 && (
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
                {filteredAndSortedMolds.length} resultado(s) encontrado(s).
            </p>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="mr-2 h-4 w-4" />
              Limpar filtros
            </Button>
          </div>
        )}
      </div>

      {filteredAndSortedMolds.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAndSortedMolds.map((mold) => (
            <MoldCard key={mold.id} mold={mold} />
          ))}
        </div>
      ) : (
        <div className="mt-16 flex flex-col items-center justify-center text-center">
            <div className="rounded-full border bg-secondary p-4">
                <Search className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="mt-6 text-2xl font-semibold">Nenhum molde encontrado</h2>
            <p className="mt-2 text-muted-foreground">Tente ajustar sua busca ou filtros.</p>
        </div>
      )}
    </div>
  );
}
