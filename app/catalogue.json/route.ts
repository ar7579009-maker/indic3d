import { getCards } from '@/lib/data';

// The full search index, loaded by the home page after its first cards are on screen.
export const revalidate = 86400;

export async function GET() {
  return Response.json(await getCards());
}
