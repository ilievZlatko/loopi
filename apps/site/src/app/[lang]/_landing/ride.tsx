import Image from 'next/image';

import { Bus } from '@/components/bus';
import { Lights } from '@/components/lights';
import { container } from '@/components/page';
import { getTexts } from '@/i18n';
import { pictures } from '@/pictures';

/** Always dark, like the Dynamic Island and the watch it shows. */
export async function Ride() {
  const { language, t } = await getTexts();
  const { ride } = t.landing;
  const { island, lockScreen, watch, getOff } = pictures[language];

  return (
    <section className="night relative isolate py-20 lg:py-32">
      <Lights
        lights={[
          {
            color: 'color-mix(in srgb, var(--glow-2) 55%, transparent)',
            phone: [340, 100, 200],
            desktop: [560, 700, 120],
          },
        ]}
      />
      <div className={container}>
        <div className="grid grid-cols-1 items-center gap-11 lg:grid-cols-[1fr_auto]">
          <div className="reveal max-w-175 lg:[--from:-4rem_0]">
            <h2 className="text-title text-balance">{ride.title}</h2>
            <p className="text-lead text-muted-foreground mt-6">{ride.lead}</p>
          </div>
          <figure className="reveal mx-auto flex [--from-scale:0.85] [--from:0_0] flex-col items-center gap-4">
            <Image
              src={island}
              alt={ride.island.picture}
              width={382}
              height={178}
              quality={85}
              className="h-auto w-full max-w-95.5"
            />
            <figcaption className="text-small font-semibold">{ride.island.title}</figcaption>
          </figure>
        </div>
        <RideBar />
        <ul className="mt-16 grid grid-cols-1 gap-16 lg:grid-cols-3 lg:gap-12">
          {[
            {
              ...ride.lockScreen,
              image: lockScreen,
              width: 312,
              size: 'w-70.5 lg:w-78',
              delay: '',
            },
            {
              ...ride.watch,
              image: watch,
              width: 324,
              size: 'w-64.5 lg:w-81',
              delay: 'lg:[--delay:120ms]',
            },
            {
              ...ride.getOff,
              image: getOff,
              width: 312,
              size: 'w-70.5 lg:w-78',
              delay: 'lg:[--delay:220ms]',
            },
          ].map(({ title, text, picture, image, width, size, delay }) => (
            <li
              key={title}
              className={`reveal flex flex-col items-center text-center [--from:0_4rem] ${delay}`}
            >
              <div className="flex items-center lg:h-[40.75rem]">
                <Image
                  src={image}
                  alt={picture}
                  width={width}
                  height={Math.round((width * image.height) / image.width)}
                  quality={85}
                  className={`h-auto max-w-full ${size}`}
                />
              </div>
              <h3 className="mt-8 text-[1.375rem] leading-tight font-bold">{title}</h3>
              <p className="text-body text-muted-foreground mt-2.5 max-w-77.5">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The app's ride bar as a decoration: the bus is on its way to the last stop. */
function RideBar() {
  return (
    <div
      aria-hidden
      className="ride-bar reveal border-edge relative mt-15 h-15 overflow-hidden rounded-full border-[1.25px] bg-black/20 max-lg:hidden"
    >
      <div className="ride bg-ride text-ink absolute inset-y-0 left-0 flex w-[55%] items-center justify-end rounded-full bg-linear-to-r from-white/50 to-transparent pr-9">
        <span className="bg-ink absolute left-[26.6%] size-4 rounded-full" />
        <Bus mood="awake" className="w-11.5 [--face:var(--ride)]" />
      </div>
      <span className="bg-foreground absolute top-1/2 left-[83.7%] size-5.5 -translate-y-1/2 rounded-full" />
    </div>
  );
}
