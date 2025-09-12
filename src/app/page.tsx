import MoldBrowser from '@/components/molds/mold-browser';
import { molds, categories } from '@/lib/data';

export default function HomePage() {
  const allMolds = molds;
  const allCategories = categories;

  return (
    <div className="container max-w-5xl py-8">
      <div className="text-center space-y-2 mb-8 px-4 sm:px-0">
        <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
          Moldes de Tricotin para Imprimir
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Navegue pela coleção, clique para visualizar e imprimir seu molde em tamanho A4.
        </p>
      </div>
      <MoldBrowser molds={allMolds} categories={allCategories} />
    </div>
  );
}
