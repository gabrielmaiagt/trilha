import Image from 'next/image';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import type { Mold } from '@/lib/types';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type MoldCardProps = {
  mold: Mold;
};

export default function MoldCard({ mold }: MoldCardProps) {
  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lg group">
      <Link href={`/molds/${mold.id}`} className="flex flex-col h-full">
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
          <CardTitle className="line-clamp-2 text-lg font-semibold group-hover:text-primary">
            {mold.title}
          </CardTitle>
        </CardContent>
        <CardFooter className="p-4 pt-0">
          <Button asChild className="w-full">
            <div>
              <Eye className="mr-2 h-4 w-4" />
              Ver Molde
            </div>
          </Button>
        </CardFooter>
      </Link>
    </Card>
  );
}
