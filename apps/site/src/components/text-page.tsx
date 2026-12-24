import { Lights } from '@/components/lights';
import { container, Page, type Path } from '@/components/page';
import { letters } from '@/lib/letters';

/** A page to read: a big title, a sentence, then two columns. */
export function TextPage({
  path,
  title,
  lead,
  note,
  children,
}: {
  path: Path;
  title: string;
  lead: string;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Page path={path}>
      <Lights
        lights={[
          { color: 'var(--glow-3)', phone: [280, -140, -80], desktop: [440, -80, -160] },
          { color: 'var(--glow-2)', phone: [300, 180, -20], desktop: [520, 900, -120] },
        ]}
      />
      <div className={`${container} flex flex-col gap-11 pt-8 pb-20 lg:gap-20 lg:pt-18 lg:pb-35`}>
        <div className="flex flex-col items-start gap-5">
          <h1 className="fit leading-[1.04] [--most:4rem] lg:[--most:7rem]" style={letters(title)}>
            {title}
          </h1>
          <p className="text-lead text-muted-foreground max-w-155">{lead}</p>
          {note}
        </div>
        {children}
      </div>
    </Page>
  );
}
