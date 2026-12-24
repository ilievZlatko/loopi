import { ClockIcon } from '@phosphor-icons/react/ssr';

import { Lights } from '@/components/lights';
import { container } from '@/components/page';
import { ThemedPicture } from '@/components/themed-picture';
import { buttonVariants } from '@/components/ui/button';
import { getTexts } from '@/i18n';
import { letters } from '@/lib/letters';
import { pictures } from '@/pictures';

export async function Hero() {
  const { language, t } = await getTexts();
  const { hero } = t.landing;

  return (
    <section className="pt-3 pb-15 lg:pt-10 lg:pb-34">
      <Lights
        lights={[
          { color: 'var(--glow-3)', phone: [320, -160, 0], desktop: [480, -60, 20] },
          { color: 'var(--glow-1)', phone: [380, -120, 520], desktop: [540, 60, 230] },
          { color: 'var(--glow-2)', phone: [360, 180, 60], desktop: [580, 880, 80] },
          { color: 'var(--glow-4)', phone: [320, 200, 720], desktop: [440, 980, 300] },
        ]}
      />
      <div
        className={`${container} grid grid-cols-1 gap-6 lg:grid-cols-[1fr_auto_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-7.5 lg:gap-y-9`}
      >
        {/* On a wide screen the two halves of the title stand on the two sides of the phone. */}
        <h1
          className="fit leading-[0.94] [--most:4.875rem] lg:contents lg:[--most:9.75rem] lg:[--room:(min(75rem,100vw_-_2.5rem)_-_27.25rem)_/_2]"
          style={letters(...hero.left, ...hero.right)}
        >
          <TitleHalf words={hero.left} className="lg:col-start-1 lg:[--from:-4rem_0]" />{' '}
          <TitleHalf words={hero.right} className="lg:col-start-3 lg:[--from:4rem_0]" />
        </h1>
        <p className="arrive text-lead max-w-120 [--delay:120ms] lg:max-w-88 lg:col-start-1 lg:row-start-2">
          {hero.lead}
        </p>
        <div className="arrive flex flex-col gap-6 [--delay:180ms] lg:col-start-3 lg:row-start-2 lg:items-start lg:gap-9">
          <p className="text-row flex gap-3 font-semibold">
            <ClockIcon weight="bold" aria-hidden className="mt-0.5 size-6 shrink-0" />
            <span>
              {hero.soon[0]}
              <br />
              {hero.soon[1]}
            </span>
          </p>
          <a href="#how-it-works" className={`${buttonVariants()} text-center lg:min-w-62.5`}>
            {hero.button}
          </a>
        </div>
        <ThemedPicture
          first
          picture={pictures[language].now}
          alt={hero.picture}
          width={373}
          className="arrive mx-auto w-88 max-w-full [--arrive-opacity:1] [--from:0_3rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-[23.3125rem] lg:max-w-none"
        />
      </div>
    </section>
  );
}

function TitleHalf({ words, className }: { words: string[]; className: string }) {
  return (
    <span className={`arrive block lg:fit lg:row-start-1 lg:pt-35 ${className}`}>
      {words.map((word) => (
        <span key={word} className="lg:block">
          {word}{' '}
        </span>
      ))}
    </span>
  );
}
