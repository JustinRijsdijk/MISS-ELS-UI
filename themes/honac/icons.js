// Key icons as inline SVG (48x48), drawn after the remote's key prints.
// They're static strings, never built from VCF data.

const svg = (body) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** A beacon (dome on a base) with light rays; fill is the dome color. */
const beacon = (fill, offsetX = 0) => `
  <g transform="translate(${offsetX} 0)">
    <path d="M14 33v-7a10 10 0 0 1 20 0v7z" fill="${fill}"/>
    <rect x="11" y="33" width="26" height="5" rx="1.5" fill="#111"/>
    <path d="M24 7v5M11.5 12.5l3.5 3.5M36.5 12.5L33 16M7 23h4M37 23h4"/>
  </g>`;

/** A black key print with white text and an arrow (stop and follow matrix). */
const matrix = (text, up) => `
  <rect x="5" y="7" width="38" height="34" rx="4" fill="#111" stroke="none"/>
  <text x="24" y="21" fill="#fff" stroke="none" font-family="Arial, sans-serif" font-size="10.5" font-weight="700" text-anchor="middle">${text}</text>
  <path d="${up ? "M15 35h18l-9-10z" : "M15 26h18l-9 10z"}" fill="#fff" stroke="none"/>`;

/** An alley light: the lamp on one side, its light lines on the other. */
const alley = (lampRight) => {
  const lamp = lampRight ? 'x="27" ' : 'x="7" ';
  const lines = lampRight ? "M6 14h15M6 20.5h15M6 27h15M6 33.5h15" : "M27 14h15M27 20.5h15M27 27h15M27 33.5h15";
  return `<rect ${lamp}y="9" width="14" height="30" rx="7" fill="#fff"/><path d="${lines}"/>`;
};

export const icons = {
  // optical and audible signals: horn and beacon
  sirenSignals: svg(`
    ${beacon("#ff5f9e", 6)}
    <path d="M4 27l9-4v12l-9-4z" fill="#fff"/>
    <path d="M13 23h4v12h-4"/>`),

  // optical signals
  optical: svg(beacon("#3aa8ff")),

  alleyLeft: svg(alley(true)),

  // takedown lights: light lines above the lamp
  takedown: svg(`
    <path d="M14 7v14M20 7v14M28 7v14M34 7v14"/>
    <rect x="9" y="24" width="30" height="15" rx="7.5" fill="#fff"/>`),

  alleyRight: svg(alley(false)),

  // PD lights / command vehicle
  command: svg(beacon("#3ddc6f")),

  // grille flashers (short press) and flashing high beams (long press)
  grille: svg(`
    <path d="M7 41L41 7"/>
    <path d="M9 8v12M13 8v12M17 8v12M21 8v9" stroke-width="2.2"/>
    <text x="34" y="40" fill="#111" stroke="none" font-family="Arial, sans-serif" font-size="11" font-weight="700" text-anchor="middle">KK</text>`),

  stopFront: svg(matrix("STOP", true)),
  stopRear: svg(matrix("STOP", false)),
  follow: svg(matrix("VOLG", false)),

  amber: svg(beacon("#ffc531")),

  power: svg(`
    <rect x="5" y="5" width="38" height="38" rx="5" fill="#111" stroke="none"/>
    <path d="M17.5 15.5a11 11 0 1 0 13 0" stroke="#fff" stroke-width="3"/>
    <path d="M24 11v12" stroke="#fff" stroke-width="3"/>`),
};
