import {
  GlobeIcon,
  InfoIcon,
  ShieldCheckIcon,
  StarIcon,
  UserIcon,
  XIcon,
} from '@phosphor-icons/react/ssr';

import { container } from '@/components/page';
import { getTexts } from '@/i18n';

export async function GoodToKnow() {
  const { good } = (await getTexts()).t.landing;

  return (
    <section
      className={`${container} grid grid-cols-1 gap-10 py-24 lg:grid-cols-[minmax(0,21.25rem)_1fr] lg:gap-15 lg:py-37.5`}
    >
      <h2 className="reveal text-title text-balance">{good.title}</h2>
      <ul>
        {[
          { ...good.position, Icon: ShieldCheckIcon },
          { ...good.account, Icon: UserIcon },
          { ...good.ads, Icon: XIcon },
          { ...good.languages, Icon: GlobeIcon },
          { ...good.tickets, Icon: InfoIcon },
          { ...good.reading, Icon: StarIcon },
        ].map(({ title, text, Icon }) => (
          <li key={title} className="reveal flex gap-5 border-t py-5.5 [--from:0_1.25rem]">
            <Icon
              weight={Icon === InfoIcon ? 'fill' : 'bold'}
              aria-hidden
              className="size-6 shrink-0"
            />
            <div className="grid flex-1 gap-1 lg:grid-cols-[15.625rem_1fr] lg:gap-7">
              <h3 className="text-row">{title}</h3>
              <p className="text-body text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
