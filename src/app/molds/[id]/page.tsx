import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { molds, categories, difficultyMap } from '@/lib/data';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Terminal, Download, Clock, BarChart3, Tag } from 'lucide-react';
import MoldCard from '@/components/molds/mold-card';
import AddToBatchButton from '@/components/molds/add-to-batch-button';

type MoldDetailPageProps = {
  params: { id: string };
};

export async function generateStaticParams() {
  return molds.map((mold) => ({
    id: mold.id,
  }));
}

export default function MoldDetailPage({ params }: MoldDetailPageProps) {
  const mold = molds.find((m) => m.id === params.id);

  if (!mold) {
    notFound();
  }

  const category = categories.find((c) => c.id === mold.categoryId);
  const relatedMolds = molds
    .filter((m) => m.categoryId === mold.categoryId && m.id !== mold.id)
    .slice(0, 3);
  const difficultyLabel = difficultyMap[mold.difficulty];

  return (
    <div className="container max-w-5xl py-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-2xl border shadow-sm">
            <Image
              src={mold.previewUrl}
              alt={`Preview of ${mold.title}`}
              width={600}
              height={450}
              className="h-full w-full object-cover"
              data-ai-hint="illustration drawing"
            />
          </div>
          <Alert className="mt-4">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Nota de Impressão</AlertTitle>
            <AlertDescription>
              Imprimir em A4, escala 100%, sem ‘Ajustar à página’.
            </AlertDescription>
          </Alert>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <Badge variant="secondary">{category?.name || 'Sem Categoria'}</Badge>
            <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
              {mold.title}
            </h1>
          </div>
          <div className="grid grid-cols-2 gap-4 text-muted-foreground">
            <div className="flex items-center gap-2 rounded-lg border p-3">
              <BarChart3 className="h-6 w-6 text-primary" />
              <div>
                <div className="text-sm">Dificuldade</div>
                <div className="font-semibold text-foreground">{difficultyLabel}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border p-3">
              <Clock className="h-6 w-6 text-primary" />
              <div>
                <div className="text-sm">Tempo</div>
                <div className="font-semibold text-foreground">{mold.timeMin}–{mold.timeMin + 15} min</div>
              </div>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Tag className="h-5 w-5 text-muted-foreground"/>
            {mold.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                {tag}
                </Badge>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button size="lg" asChild>
              <a href={mold.fileUrl} target="_blank" rel="noopener noreferrer">
                <Download className="mr-2 h-4 w-4" />
                Baixar PDF A4
              </a>
            </Button>
            <AddToBatchButton mold={mold} />
          </div>
        </div>
      </div>

      {relatedMolds.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">Outros do mesmo tema</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedMolds.map((related) => (
              <MoldCard key={related.id} mold={related} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
