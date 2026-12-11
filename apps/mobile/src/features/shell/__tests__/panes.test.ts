import { panesFor } from '../panes';

describe('panesFor', () => {
  it('keeps the phone layout and the bottom tab bar on upright phones', () => {
    const phone = panesFor(402, 874);
    expect(phone.split).toBe(false);
    expect(phone.rail).toBe(false);
    expect(phone.column).toEqual({ left: 16, width: 370 });
  });

  it('keeps the rail on the closed Duo, with one column clear of it', () => {
    const closed = panesFor(466, 678);
    expect(closed.split).toBe(false);
    expect(closed.rail).toBe(true);
    expect(closed.column).toEqual({ left: 16, width: 466 - 16 - 96 });
  });

  it('keeps the phone layout on a wide but upright screen', () => {
    expect(panesFor(820, 1180).split).toBe(false);
    expect(panesFor(820, 1180).rail).toBe(true);
  });

  it('splits the open Duo at the fold, as drawn', () => {
    const panes = panesFor(951, 669);
    if (!panes.split) throw new Error('expected a split');
    expect(panes.fold).toBe(475);
    expect(panes.rail).toBe(true);
    expect(panes.column).toEqual({ left: 16, width: 450 });
    expect(panes.panel.left).toBe(489);
    // The panel stops short of the rail on the right edge.
    expect(panes.panel.left + panes.panel.width).toBe(951 - 96);
  });

  it('never puts the column or the panel on the fold', () => {
    for (const width of [720, 951, 1200]) {
      const panes = panesFor(width, 600);
      if (!panes.split) throw new Error('expected a split');
      expect(panes.column.left + panes.column.width).toBeLessThan(panes.fold);
      expect(panes.panel.left).toBeGreaterThan(panes.fold);
    }
  });
});
