import { notFound } from 'next/navigation';
import Link from 'next/link';
import { molds } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Download, ArrowLeft } from 'lucide-react';

type MoldDetailPageProps = {
  params: { id: string };
};

function getEmbedUrl(googleDriveUrl: string): string {
    const fileIdMatch = googleDriveUrl.match(/d\/(.*?)\//);
    if (fileIdMatch && fileIdMatch[1]) {
        return `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`;
    }
    // Fallback for different URL structure if needed
    const fileIdFromView = googleDriveUrl.split('/').pop()?.split('?')[0];
     if(fileIdFromView) {
        return `https://drive.google.com/file/d/${fileIdFromView}/preview`;
     }
    return '';
}

function getDownloadUrl(googleDriveUrl: string): string {
    const fileIdMatch = googleDriveUrl.match(/d\/(.*?)\//);
    if (fileIdMatch && fileIdMatch[1]) {
        return `https://drive.google.com/uc?export=download&id=${fileIdMatch[1]}`;
    }
    const fileIdFromView = googleDriveUrl.split('/').pop()?.split('?')[0];
    if (fileIdFromView) {
      return `https://drive.google.com/uc?export=download&id=${fileIdFromView}`;
    }
    return googleDriveUrl; // fallback to original url
}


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
  
  const embedUrl = getEmbedUrl(mold.fileUrl);
  const downloadUrl = getDownloadUrl(mold.fileUrl);

  return (
    <div className="container max-w-5xl py-4 sm:py-6">
        <div className="space-y-4">
            <div className="px-4 sm:px-0 mb-4">
              <Button asChild variant="outline" className="mb-4">
                <Link href="/">
                  <ArrowLeft className="mr-2" />
                  Voltar para todos os moldes
                </Link>
              </Button>
            </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight lg:text-4xl px-4 sm:px-0">
            {mold.title}
          </h1>
          <div className="w-full aspect-[4/5] sm:aspect-video rounded-lg border shadow-sm bg-gray-100">
            {embedUrl ? (
                <iframe
                    src={embedUrl}
                    className="h-full w-full sm:rounded-lg"
                    allow="autoplay"
                ></iframe>
            ) : (
                <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">Não foi possível carregar o molde.</p>
                </div>
            )}
          </div>
          <div className="px-4 sm:px-0">
            <Button asChild size="lg" className="w-full sm:w-auto">
                <a href={downloadUrl} download>
                    <Download className="mr-2" />
                    Baixar Molde
                </a>
            </Button>
          </div>
        </div>
    </div>
  );
}
