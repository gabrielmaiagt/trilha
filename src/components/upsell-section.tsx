import Image from 'next/image';
import { Lock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const UPSELL_URL = 'https://www.example.com/upsell'; // Placeholder URL

const placeholderImages = [
  'https://picsum.photos/seed/upsell1/400/300',
  'https://picsum.photos/seed/upsell2/400/300',
  'https://picsum.photos/seed/upsell3/400/300',
];

export default function UpsellSection() {
  return (
    <div className="bg-secondary/50 py-16">
      <div className="container max-w-5xl text-center">
        <h2 className="text-3xl font-extrabold tracking-tight">
          +200 Moldes Premium
        </h2>
        <p className="mt-2 text-lg text-muted-foreground">
          Eleve seu artesanato com nossa coleção exclusiva de moldes avançados.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {placeholderImages.map((src, index) => (
            <Card key={index} className="overflow-hidden">
              <CardContent className="relative p-0">
                <Image
                  src={src}
                  alt="Premium mold preview"
                  width={400}
                  height={300}
                  className="aspect-[4/3] w-full object-cover blur-md"
                  data-ai-hint="pattern craft"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Lock className="h-12 w-12 text-white/70" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button size="lg" className="mt-8" asChild>
          <a href={UPSELL_URL} target="_blank" rel="noopener noreferrer">
            Quero desbloquear agora
          </a>
        </Button>
      </div>
    </div>
  );
}
