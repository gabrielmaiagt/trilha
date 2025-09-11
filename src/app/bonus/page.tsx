import { bonusItems } from '@/lib/data';
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Link as LinkIcon, Download } from 'lucide-react';
import type { BonusItem } from '@/lib/types';

function BonusCard({ item }: { item: BonusItem }) {
  const Icon = item.type === 'pdf' ? FileText : LinkIcon;
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between">
            <CardTitle>{item.title}</CardTitle>
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <Icon className="h-6 w-6" />
            </div>
        </div>
        <CardDescription>{item.description}</CardDescription>
      </CardHeader>
      <CardFooter className="mt-auto">
        <Button asChild className="w-full">
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            <Download className="mr-2 h-4 w-4" />
            Baixar Agora
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function BonusPage() {
  return (
    <div className="container max-w-5xl py-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
          Conteúdo Bônus
        </h1>
        <p className="mt-2 max-w-2xl mx-auto text-lg text-muted-foreground">
          Baixe, imprima e comece hoje. Materiais extras para acelerar seu trabalho.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {bonusItems.map((item) => (
          <BonusCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
