import type { Metadata } from 'next';

import { Page } from '@/components/page';
import { getTexts } from '@/i18n';
import { alternates } from '@/lib/alternates';

import { Cities } from './_landing/cities';
import { ComingSoon } from './_landing/coming-soon';
import { GoodToKnow } from './_landing/good-to-know';
import { Hero } from './_landing/hero';
import { Plan } from './_landing/plan';
import { Ride } from './_landing/ride';
import { Times } from './_landing/times';

export async function generateMetadata(): Promise<Metadata> {
  const { language } = await getTexts();
  return { alternates: alternates(language, '') };
}

export default function Home() {
  return (
    <Page path="">
      <Hero />
      <Times />
      <Plan />
      <Ride />
      <Cities />
      <GoodToKnow />
      <ComingSoon />
    </Page>
  );
}
