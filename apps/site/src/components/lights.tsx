import type { CSSProperties } from 'react';

/** Diameter, then the left and top edge, in the 390 and 1440 px wide designs. */
type Place = [size: number, x: number, y: number];

export interface Light {
  color: string;
  phone?: Place;
  desktop?: Place;
}

const nowhere: Place = [0, 0, 0];

/** Aura's soft coloured lights behind an area. Never behind a map. */
export function Lights({ lights }: { lights: Light[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute top-0 left-1/2 h-full w-97.5 -translate-x-1/2 lg:w-360">
        {lights.map(({ color, phone = nowhere, desktop = nowhere }) => (
          <span
            key={color}
            className="light"
            style={
              {
                '--light': color,
                '--phone-size': phone[0],
                '--phone-x': phone[1],
                '--phone-y': phone[2],
                '--desktop-size': desktop[0],
                '--desktop-x': desktop[1],
                '--desktop-y': desktop[2],
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
