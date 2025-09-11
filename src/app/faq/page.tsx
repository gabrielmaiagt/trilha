import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { faqItems } from '@/lib/data';

export default function FaqPage() {
  return (
    <div className="container max-w-3xl py-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
          Perguntas Frequentes
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Tudo o que você precisa saber para começar a usar seus moldes.
        </p>
      </div>

      <Accordion type="single" collapsible className="mt-8 w-full">
        {faqItems.map((item, index) => (
          <AccordionItem key={index} value={`item-${index}`}>
            <AccordionTrigger className="text-left font-semibold">
              {item.question}
            </AccordionTrigger>
            <AccordionContent className="text-base text-muted-foreground">
              {item.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
