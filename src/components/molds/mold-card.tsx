import Image from 'next/image';
import Link from 'next/link';
import { Download, Clock, BarChart3, Tag } from 'lucide-react';
import type { Mold } from '@/lib/types';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { difficultyMap } from '@/lib/data';

type MoldCardProps = {
  mold: Mold;
};

export default function MoldCard({ mold }: MoldCardProps) {
  const difficultyLabel = difficultyMap[mold.difficulty];

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lg">
      <CardHeader className="p-0">
        <div className="aspect-[4/3] w-full overflow-hidden">
          <Image
            src={mold.previewUrl}
            alt={`Preview of ${mold.title}`}
            width={400}
            height={300}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            data-ai-hint="illustration drawing"
          />
        </div>
      </CardHeader>
      <CardContent className="flex-grow p-4">
        <CardTitle className="mb-2 line-clamp-2 text-lg font-semibold">
          {mold.title}
        </CardTitle>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
                <BarChart3 className="h-4 w-4" />
                <span>{difficultyLabel}</span>
            </div>
            <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{mold.timeMin}min</span>
            </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {mold.tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="grid grid-cols-2 gap-2 p-4 pt-0">
        <Button asChild className="w-full">
          <a href={mold.fileUrl} target="_blank" rel="noopener noreferrer">
            <Download className="mr-2 h-4 w-4" />
            Baixar PDF A4
          </a>
        </Button>
        <Button variant="outline" asChild className="w-full">
          <Link href={`/molds/${mold.id}`}>Ver detalhes</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
