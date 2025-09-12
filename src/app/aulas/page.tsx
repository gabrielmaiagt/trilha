import { bonusItems } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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

export default function AulasPage() {
  const videoItems = bonusItems.filter(item => item.type === 'video');

  return (
    <div className="container max-w-5xl py-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
          Aulas Bônus
        </h1>
        <p className="mt-2 max-w-2xl mx-auto text-lg text-muted-foreground">
          Aproveite estas aulas em vídeo para aprimorar suas habilidades.
        </p>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-1">
        {videoItems.map((item) => {
            const embedUrl = getEmbedUrl(item.url);
            return (
                <Card key={item.id}>
                    <CardHeader>
                        <CardTitle>{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {embedUrl ? (
                            <div className="aspect-video w-full rounded-lg border shadow-sm bg-gray-100">
                                <iframe
                                    src={embedUrl}
                                    className="h-full w-full rounded-lg"
                                    allow="autoplay; encrypted-media"
                                    allowFullScreen
                                    title={item.title}
                                ></iframe>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-48 bg-muted rounded-lg">
                                <p className="text-muted-foreground">Não foi possível carregar o vídeo.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            );
        })}
      </div>
    </div>
  );
}
