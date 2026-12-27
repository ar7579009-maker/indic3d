import { getAssets } from '@/lib/data';
import { Catalogue } from './catalogue';
import { RequestSection } from './components/request-section';

export const revalidate = 300;

export default async function Home() {
  return (
    <Catalogue assets={await getAssets()}>
      <RequestSection />
    </Catalogue>
  );
}
