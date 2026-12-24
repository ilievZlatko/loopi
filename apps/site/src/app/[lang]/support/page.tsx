import type { Metadata } from 'next';

import { TextPage } from '@/components/text-page';
import { ToDecide } from '@/components/to-decide';
import { buttonVariants } from '@/components/ui/button';
import { getTexts } from '@/i18n';
import { alternates } from '@/lib/alternates';
import { site } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const { language, t } = await getTexts();
  return {
    title: t.support.title,
    description: t.support.lead,
    alternates: alternates(language, '/support'),
  };
}

export default async function Support() {
  const { title, lead, write, topics } = (await getTexts()).t.support;

  return (
    <TextPage path="/support" title={title} lead={lead}>
      <div className="grid grid-cols-1 items-start gap-14 lg:grid-cols-[23.75rem_minmax(0,45rem)] lg:gap-25">
        <section className="border-edge bg-secondary shadow-glass flex flex-col gap-5 rounded-xl border-[1.25px] px-6 py-7">
          <h2 className="text-[1.375rem] leading-tight font-bold">{write.title}</h2>
          <p className="text-body text-muted-foreground">{write.text}</p>
          {site.email ? (
            <>
              <p className="text-row wrap-anywhere">{site.email}</p>
              <a href={`mailto:${site.email}`} className={buttonVariants()}>
                {write.button}
              </a>
            </>
          ) : (
            <ToDecide>{write.undecided}</ToDecide>
          )}
        </section>
        <div className="flex flex-col gap-12 lg:gap-16">
          {topics.map((topic) => (
            <section key={topic.title}>
              <h2 className="text-subtitle mb-3">{topic.title}</h2>
              {topic.questions.map(({ question, answer }) => (
                <div key={question} className="border-b py-5">
                  <h3 className="text-row">{question}</h3>
                  <p className="text-body text-muted-foreground mt-2 max-w-165">{answer}</p>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </TextPage>
  );
}
