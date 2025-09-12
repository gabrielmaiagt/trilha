import MoldBrowser from '@/components/molds/mold-browser';
import { molds, categories } from '@/lib/data';

export default function HomePage() {
  // In a real app, you would fetch this data from a database.
  const allMolds = molds;
  const allCategories = categories;

  return (
    <>
      <MoldBrowser molds={allMolds} categories={allCategories} />
    </>
  );
}
