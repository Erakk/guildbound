// Material icons (viewBox 0 0 24 24): two logs, cut stone blocks, an iron ingot, a tied bundle of
// herbs and a stretched hide. Each is one bold shape, so it still reads at the top bar's 16 px; the fills
// are light enough to stand on the dark bar, and the dark outline carries them on parchment.

import type { Material } from '../core/types';

const OL = '#1B140E';
const P = (d: string, fill: string, w = 1.5) => `<path d="${d}" fill="${fill}" stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d: string, c: string, w = 1.2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** One log lying on its side: brown bark from (x0, y0) to the pale cut end at (x, y), with a ring in it. */
function log(x0: number, y0: number, x: number, y: number, r: number): string {
  const bark = `M${x0} ${y0}L${x} ${y}`;
  return line(bark, OL, 2 * r + 1.5) + line(bark, '#9A6534', 2 * r - 1.5) + line(`M${x0 + 0.5} ${y0 - r + 2.2}L${x - r - 1} ${y - r + 2.2}`, '#C68E54', 1.2)
    + `<circle cx="${x}" cy="${y}" r="${r}" fill="#EFD09A" stroke="${OL}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="none" stroke="#B5803F" stroke-width="1.1"/>`;
}

const ART: Record<Material, () => string> = {
  // Two logs, one on the other: brown bark, pale cut ends.
  wood: () => log(5, 7.6, 14.6, 8.4, 4.2) + log(6, 15.6, 17.6, 16.4, 4.6),
  // Three cut blocks laid like a wall: two below, one across the joint.
  stone: () => P('M1.5 12.5H11.5V21H1.5Z', '#989488') + P('M11.5 12.5H22.5V21H11.5Z', '#A8A498') + P('M5.5 4H18.5V12.5H5.5Z', '#A09C90')
    + line('M7 6H17M3 14.5H10M13 14.5H21', '#D6D2C4', 1.3)
    + line('M14.5 8L13 10.5M5 17.5L6.5 19M17.5 17L19 18.5', '#6A665C', 1),
  // One ingot: a bright top, a darker front and end, and a glint.
  iron: () => P('M6.5 6.5H20L17.5 12H3Z', '#DCE4EC') + P('M3 12H17.5L19.5 19.5H1.5Z', '#9FADBB') + P('M17.5 12L20 6.5L22.5 13.5L19.5 19.5Z', '#6F7D8B')
    + line('M8 8.2H13.5', '#FFFFFF', 1.3) + line('M4.5 17H10', '#7F8D9B', 1.1),
  // Three leaves tied at the stems.
  herbs: () => line('M12 16.5L9.5 22M12 16.5V22.5M12 16.5L14.5 22', OL, 3) + line('M12 16.5L9.5 22M12 16.5V22.5M12 16.5L14.5 22', '#5E8A3E', 1.2)
    + P('M12 17C6.5 16.5 2.5 12.5 1.5 6.5C7.5 7 11.5 11 12 17Z', '#7CAC52') + P('M12 17C17.5 16.5 21.5 12.5 22.5 6.5C16.5 7 12.5 11 12 17Z', '#7CAC52')
    + P('M12 17C8 12.5 8 6 12 1.5C16 6 16 12.5 12 17Z', '#A4CF6E')
    + line('M12 15V6M10.5 15L5.5 10M13.5 15L18.5 10', '#4F7A3A', 0.9)
    + P('M9.6 15.6H14.4V18.2H9.6Z', '#E2B84A', 1.2),
  // A pelt pegged out to dry: neck up, four legs, a short tail.
  hides: () => P('M9.5 2H14.5L15.3 5.2L21.5 3.5L22.3 7.8L18 10L18.4 14.2L22.5 17.2L20.3 21L15.4 18.4L12 22.5L8.6 18.4L3.7 21L1.5 17.2L5.6 14.2L6 10L1.7 7.8L2.5 3.5L8.7 5.2Z', '#B67C48')
    + `<path d="M10.6 5.5H13.4L14.2 8.2L16.6 8.6L16.2 14.6L14.4 16.6L12 18.4L9.6 16.6L7.8 14.6L7.4 8.6L9.8 8.2Z" fill="#E3B886"/>`
    + line('M12 8V15.5', '#B67C48', 1),
};

/** A material's icon as a complete SVG, `size` pixels square. */
export function materialIcon(m: Material, size = 16): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ART[m]()}</svg>`;
}
