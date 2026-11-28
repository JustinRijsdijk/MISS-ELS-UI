// Key prints as inline SVG (48x48): white on the dark keys, like the remote.
// They're static strings, never built from VCF data. The print color comes
// from CSS (currentColor), so lit keys can glow.

const svg = (body) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** A beacon (dome on a base) with light rays; fill is the dome color. */
const beacon = (fill, offsetX = 0) => `
  <g transform="translate(${offsetX} 0)">
    <path d="M15 33v-7a9 9 0 0 1 18 0v7z" fill="${fill}" stroke="${fill}"/>
    <rect x="12" y="33" width="24" height="5" rx="1" fill="currentColor" stroke="none"/>
    <path d="M24 7v5M12.5 12.5l3.5 3.5M35.5 12.5L32 16M8 23h4M36 23h4" stroke="${fill}"/>
  </g>`;

/** White text with an arrow (stop and follow matrix). */
const matrix = (text, up) => `
  <text x="24" y="21" fill="currentColor" stroke="none" font-family="Arial, sans-serif" font-size="12" font-weight="700" text-anchor="middle">${text}</text>
  <path d="${up ? "M13 37h22l-11-11z" : "M13 26h22l-11 11z"}" fill="currentColor" stroke="none"/>`;

/** An alley light: the lamp on one side, its light lines on the other. */
const alley = (lampRight) => {
  const lampX = lampRight ? 27 : 9;
  const lines = lampRight
    ? "M7 14h14M7 20.5h14M7 27h14M7 33.5h14"
    : "M27 14h14M27 20.5h14M27 27h14M27 33.5h14";
  return `<rect x="${lampX}" y="9" width="12" height="30" rx="6" fill="currentColor" stroke="none"/><path d="${lines}"/>`;
};

export const icons = {
  // optical and audible signals: horn and beacon
  sirenSignals: svg(`
    ${beacon("#ff7fb0", 5)}
    <path d="M4 27l9-4v12l-9-4z" fill="#ff7fb0" stroke="#ff7fb0"/>
    <path d="M13 24.5h4v9h-4" stroke="#ff7fb0"/>`),

  // optical signals
  optical: svg(beacon("#5cc8ff")),

  alleyLeft: svg(alley(true)),

  // takedown lights: light lines above the lamp
  takedown: svg(`
    <path d="M15 7v13M21 7v13M27 7v13M33 7v13"/>
    <rect x="9" y="24" width="30" height="14" rx="7" fill="currentColor" stroke="none"/>`),

  alleyRight: svg(alley(false)),

  // PD lights / command vehicle
  command: svg(beacon("#6fe08f")),

  // grille flashers (short press) and flashing high beams (long press)
  grille: svg(`
    <path d="M8 41L40 9"/>
    <path d="M9 8v11M13 8v11M17 8v11M21 8v8" stroke-width="2.2"/>
    <text x="34" y="41" fill="currentColor" stroke="none" font-family="Arial, sans-serif" font-size="11" font-weight="700" text-anchor="middle">KK</text>`),

  stopFront: svg(matrix("STOP", true)),
  stopRear: svg(matrix("STOP", false)),
  follow: svg(matrix("VOLG", false)),

  amber: svg(beacon("#ffd54a")),

  power: svg(`
    <path d="M16.5 15a12 12 0 1 0 15 0" stroke-width="3"/>
    <path d="M24 9v14" stroke-width="3"/>`),
};
