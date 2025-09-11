import TaggerForm from "@/components/admin/tagger-form";
import { categories, molds } from "@/lib/data";

export default function TaggerPage() {
    const existingTags = [...new Set(molds.flatMap(m => m.tags))];

    return (
        <div className="container max-w-2xl py-8">
            <div className="text-center">
                <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
                    Ferramenta de Tags Inteligente
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                    Use a IA para sugerir tags relevantes para novos moldes.
                </p>
            </div>
            <TaggerForm categories={categories} existingTags={existingTags} />
        </div>
    );
}