import { LightningIcon, PathIcon, PersonSimpleWalkIcon } from '@phosphor-icons/react/ssr';

import { container } from '@/components/page';
import { ThemedPicture } from '@/components/themed-picture';
import { getTexts } from '@/i18n';
import { pictures } from '@/pictures';

export async function Plan() {
  const { language, t } = await getTexts();
  const { plan } = t.landing;

  return (
    <section
      className={`${container} grid grid-cols-1 items-center gap-11 py-24 lg:grid-cols-[1fr_auto] lg:gap-20 lg:py-40 xl:gap-37.5 xl:px-20`}
    >
      <div className="reveal max-w-150 lg:[--from:-4rem_0]">
        <h2 className="text-title text-balance">{plan.title}</h2>
        <p className="text-lead text-muted-foreground mt-6 max-w-135">{plan.lead}</p>
        <ul className="mt-9 max-w-135">
          {[
            { ...plan.fastest, Icon: LightningIcon },
            { ...plan.lessWalking, Icon: PersonSimpleWalkIcon },
            { ...plan.fewerChanges, Icon: PathIcon },
          ].map(({ title, text, Icon }) => (
            <li key={title} className="flex gap-4 border-t py-4">
              <Icon weight="fill" aria-hidden className="size-6 shrink-0" />
              <div>
                <h3 className="text-row">{title}</h3>
                <p className="text-body text-muted-foreground mt-0.5">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <ThemedPicture
        picture={pictures[language].routes}
        alt={plan.picture}
        width={373}
        className="reveal mx-auto w-88 max-w-full [--from:0_4rem] lg:[--from:5rem_0] lg:w-[23.3125rem] lg:max-w-none"
      />
    </section>
  );
}
