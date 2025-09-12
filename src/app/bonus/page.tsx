import { bonusItems } from '@/lib/data';

function getEmbedUrl(googleDriveUrl: string): string {
  const fileId = googleDriveUrl.match(/d\/(.*?)\//)?.[1];
  return fileId ? `https://drive.google.com/file/d/${fileId}/preview` : '';
}

export default function BonusPage() {
  const pdfItems = bonusItems.filter(item => item.type === 'pdf');

  return (
    <div className="container max-w-5xl py-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
          Seus Moldes de Tricotin
        </h1>
        <p className="mt-2 max-w-2xl mx-auto text-lg text-muted-foreground">
          Visualize e imprima os moldes diretamente abaixo.
        </p>
      </div>

      <div className="mt-8 space-y-12">
        {pdfItems.map((item) => {
            const embedUrl = getEmbedUrl(item.url);
            return (
                <div key={item.id} className="space-y-4">
                    <h2 className="text-2xl font-bold">{item.title}</h2>
                    <div className="aspect-[4/3] w-full rounded-lg border shadow-sm">
                        <iframe
                            src={embedUrl}
                            className="h-full w-full rounded-lg"
                            allow="autoplay"
                        ></iframe>
                    </div>
                </div>
            );
        })}
      </div>
    </div>
  );
}
