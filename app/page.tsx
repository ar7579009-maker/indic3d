import { getCards } from '@/lib/data';
import { Catalogue } from './catalogue';
import { RequestSection } from './components/request-section';

export const revalidate = 86400;

export default async function Home() {
  const cards = await getCards();
  return (
    <Catalogue initial={cards.slice(0, 60)} total={cards.length}>
      <RequestSection />
    </Catalogue>
  );
}
