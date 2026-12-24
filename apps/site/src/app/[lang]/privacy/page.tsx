import type { Metadata } from 'next';

import { TextPage } from '@/components/text-page';
import { ToDecide } from '@/components/to-decide';
import { getTexts } from '@/i18n';
import type { Block } from '@/i18n/en';
import { alternates } from '@/lib/alternates';
import { site } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const { language, t } = await getTexts();
  return {
    title: t.privacy.title,
    description: t.privacy.lead,
    alternates: alternates(language, '/privacy'),
  };
}

export default async function Privacy() {
  const { title, lead, draft, onThisPage, sections, questions } = (await getTexts()).t.privacy;
  const list = [
    ...Object.entries(sections).map(([id, section]) => ({ id, ...section })),
    { id: 'questions', title: questions.title, text: [] },
  ];

  return (
    <TextPage path="/privacy" title={title} lead={lead} note={<ToDecide>{draft}</ToDecide>}>
      <div className="grid grid-cols-1 items-start lg:grid-cols-[minmax(0,23.75rem)_minmax(0,41.25rem)] lg:gap-25">
        <nav aria-labelledby="on-this-page" className="max-lg:hidden">
          <h2 id="on-this-page" className="text-small text-muted-foreground mb-2 font-bold">
            {onThisPage}
          </h2>
          <ul className="flex flex-col gap-1">
            {list.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="text-body inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-11 lg:gap-14">
          {list.map(({ id, title, text }) => (
            <section key={id} id={id} className="flex flex-col items-start gap-3.5">
              <h2 className="text-[1.375rem] leading-tight font-bold lg:text-[1.75rem] lg:font-medium lg:tracking-[-0.02em]">
                {title}
              </h2>
              {text.map((block) => (
                <Paragraph key={typeof block === 'string' ? block : block.fact} block={block} />
              ))}
              {id === 'questions' &&
                (site.email ? (
                  <p className="text-body text-muted-foreground">
                    {questions.text}{' '}
                    <a href={`mailto:${site.email}`} className="font-bold underline">
                      {site.email}
                    </a>
                  </p>
                ) : (
                  <ToDecide>{questions.undecided}</ToDecide>
                ))}
            </section>
          ))}
        </div>
      </div>
    </TextPage>
  );
}

function Paragraph({ block }: { block: Block }) {
  if (typeof block === 'string') return <p className="text-body text-muted-foreground">{block}</p>;
  const fact = site[block.fact];
  return fact ? (
    <p className="text-body text-muted-foreground">{fact}</p>
  ) : (
    <ToDecide>{block.undecided}</ToDecide>
  );
}
