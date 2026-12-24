import { Bus } from '@/components/bus';
import { Lights } from '@/components/lights';
import { container } from '@/components/page';
import { getTexts } from '@/i18n';
import { letters } from '@/lib/letters';

export async function ComingSoon() {
  const { soon } = (await getTexts()).t.landing;

  return (
    <section className="relative isolate mb-9 bg-linear-to-b from-(--alert-top) to-(--alert-bottom) py-20 lg:mb-12 lg:pt-27.5 lg:pb-30">
      <Lights
        lights={[
          { color: 'var(--alert-1)', phone: [320, 20, 240], desktop: [560, 420, 220] },
          { color: 'var(--alert-2)', phone: [300, -80, 20], desktop: [460, 80, 40] },
          { color: 'var(--alert-3)', phone: [280, 200, 320], desktop: [480, 900, 280] },
          { color: 'var(--alert-4)', phone: [240, 190, -20], desktop: [400, 860, -60] },
        ]}
      />
      <div className={`${container} flex flex-col items-center gap-9 text-center lg:gap-11`}>
        <div aria-hidden className="relative grid size-70 place-items-center lg:size-95">
          <span className="bg-secondary absolute inset-0 rounded-full opacity-44" />
          <span className="bg-secondary absolute inset-[11%] rounded-full opacity-52" />
          <span className="border-edge bg-secondary shadow-glass absolute inset-[22%] rounded-full border-[1.5px]" />
          <Bus mood="happy" className="reveal relative w-24 [--from:-5rem_0] lg:w-33" />
        </div>
        <div className="reveal">
          <h2
            className="fit leading-none text-balance [--most:4rem] lg:[--most:8rem]"
            style={letters(soon.title)}
          >
            {soon.title}
          </h2>
          <p className="text-lead mt-5 text-balance">{soon.text}</p>
        </div>
      </div>
    </section>
  );
}
