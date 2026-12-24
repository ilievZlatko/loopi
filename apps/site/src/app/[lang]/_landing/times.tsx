import { BroadcastIcon, ClockIcon, WarningIcon } from '@phosphor-icons/react/ssr';

import { Bus } from '@/components/bus';
import { container } from '@/components/page';
import { getTexts } from '@/i18n';

const times = [
  { key: 'live', mood: 'awake', Icon: BroadcastIcon, weight: 'fill', delay: '' },
  { key: 'late', mood: 'late', Icon: WarningIcon, weight: 'fill', delay: 'lg:[--delay:110ms]' },
  {
    key: 'timetable',
    mood: 'asleep',
    Icon: ClockIcon,
    weight: 'bold',
    delay: 'lg:[--delay:200ms]',
  },
] as const;

export async function Times() {
  const { times: texts } = (await getTexts()).t.landing;

  return (
    <section
      id="how-it-works"
      className={`${container} flex flex-col gap-11 pt-9 lg:gap-16 lg:pt-15`}
    >
      <h2 className="reveal text-title text-balance">{texts.title}</h2>
      <ul className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-12">
        {times.map(({ key, mood, Icon, weight, delay }) => (
          <li key={key} className={`reveal flex gap-5 lg:flex-col lg:gap-6 ${delay}`}>
            <div className="bg-secondary relative grid size-[84px] shrink-0 place-items-center rounded-full lg:size-33">
              {mood === 'asleep' ? (
                <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
                  <circle
                    cx="50%"
                    cy="50%"
                    r="50%"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="1 7"
                  />
                </svg>
              ) : (
                <span className="border-edge shadow-glass absolute inset-0 rounded-full border-[1.5px]" />
              )}
              <Bus mood={mood} className="relative w-[52px] lg:w-20.5" />
            </div>
            <div className="min-w-0">
              <h3>
                <span className="text-title block leading-none">{texts[key].time}</span>{' '}
                <span className="text-row mt-2.5 flex items-center gap-2">
                  <Icon weight={weight} aria-hidden className="size-5 shrink-0" />
                  {texts[key].status}
                </span>
              </h3>
              <p className="text-body text-muted-foreground mt-2 max-w-120 lg:max-w-85">
                {texts[key].text}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="reveal text-row max-w-155 font-semibold">{texts.note}</p>
    </section>
  );
}
