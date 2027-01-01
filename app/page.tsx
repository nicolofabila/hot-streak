import type { Metadata } from 'next';
import { headers } from 'next/headers';
import App from '@/components/App';

/** A shared room link names its room in the preview. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ room?: string | string[] }> }): Promise<Metadata> {
  const { room } = await searchParams;
  const code = typeof room === 'string' && /^[A-Z0-9]{4}$/i.test(room) ? room.toUpperCase() : '';
  const host = (await headers()).get('host') ?? 'localhost:3000';
  const title = code ? `Join my race: room ${code}` : 'Fumble Cup';
  const description = code ? 'Tap to grab a seat. Four clumsy mascots, up to 9 players.' : 'Bet on four clumsy mascots with up to 9 players, each on your own phone.';
  const image = { url: '/preview.png', width: 1200, height: 630, alt: 'Four pixel mascots running down a track past a cheering crowd' };
  return {
    metadataBase: new URL(`${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}`),
    title: 'Fumble Cup', description,
    openGraph: { type: 'website', siteName: 'Fumble Cup', title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default function Page() { return <App />; }
