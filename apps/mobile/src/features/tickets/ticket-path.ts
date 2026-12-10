/**
 * The outline of a ticket card as an SVG path: a rounded rectangle with a
 * half-circle notch bitten out of each end of the tear line. With `side` the
 * tear line is vertical at x = `tear` (notches in the top and bottom edges);
 * otherwise it is horizontal at y = `tear` (notches in the left and right
 * edges). Every notch arc uses sweep 0, which curves it into the card. With
 * `scoop` the four corners are cut the same way, as quarter circles the size of
 * the notches, instead of rounded.
 */
export function ticketPath(
  width: number,
  height: number,
  {
    tear,
    side,
    radius,
    notch,
    scoop = false,
  }: { tear: number; side: boolean; radius: number; notch: number; scoop?: boolean },
): string {
  const w = width;
  const h = height;
  const n = notch;
  const r = Math.min(scoop ? n : radius, w / 2, h / 2);
  const arc = (x: number, y: number) => `A ${n} ${n} 0 0 0 ${x} ${y}`;
  const corner = (x: number, y: number) => `A ${r} ${r} 0 0 ${scoop ? 0 : 1} ${x} ${y}`;

  if (side) {
    return [
      `M ${r} 0`,
      `H ${tear - n}`,
      arc(tear + n, 0),
      `H ${w - r}`,
      corner(w, r),
      `V ${h - r}`,
      corner(w - r, h),
      `H ${tear + n}`,
      arc(tear - n, h),
      `H ${r}`,
      corner(0, h - r),
      `V ${r}`,
      corner(r, 0),
      'Z',
    ].join(' ');
  }
  return [
    `M ${r} 0`,
    `H ${w - r}`,
    corner(w, r),
    `V ${tear - n}`,
    arc(w, tear + n),
    `V ${h - r}`,
    corner(w - r, h),
    `H ${r}`,
    corner(0, h - r),
    `V ${tear + n}`,
    arc(0, tear - n),
    `V ${r}`,
    corner(r, 0),
    'Z',
  ].join(' ');
}
