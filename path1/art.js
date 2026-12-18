// «رحلة الشرارة» — every picture in the game is drawn here as SVG, in code.
// Each part is drawn around (0,0) so a scene can place it with translate/scale.
// Parts that switch on and off carry both looks: `.on-only` and `.off-only` layers are faded by CSS.

export const SVGNS = 'http://www.w3.org/2000/svg';
const INK = '#24163a';

// ------------------------------------------------------------------ Shirara, the spark
export function shirara(cls = '') {
  return `<g class="shirara ${cls}">
    <g class="sh-inner">
      <circle class="sh-glow" r="64" fill="url(#gGlow)"/>
      <path class="sh-tuft" d="M-18,-22 L-15,-50 L-4,-33 L5,-62 L13,-31 L27,-49 L21,-18 Z" fill="url(#gTuft)" stroke="#e07b00" stroke-width="2.6" stroke-linejoin="round"/>
      <circle r="31" fill="url(#gSpark)" stroke="#e58a00" stroke-width="2.6"/>
      <ellipse cx="-11" cy="-15" rx="9" ry="5" fill="#fff" opacity=".6" transform="rotate(-28 -11 -15)"/>
      <g class="sh-eyes">
        <ellipse cx="-11" cy="-2" rx="5.4" ry="7.4" fill="${INK}"/><ellipse cx="11" cy="-2" rx="5.4" ry="7.4" fill="${INK}"/>
        <circle cx="-9" cy="-5.5" r="2.2" fill="#fff"/><circle cx="13" cy="-5.5" r="2.2" fill="#fff"/>
      </g>
      <ellipse cx="-21" cy="9" rx="6" ry="3.6" fill="#ff6f86" opacity=".6"/><ellipse cx="21" cy="9" rx="6" ry="3.6" fill="#ff6f86" opacity=".6"/>
      <path class="sh-mouth" d="M-8,10 Q0,20 8,10 Z" fill="#8a2a40" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-30,6 l-12,-6 M30,6 l12,-6" stroke="#ffb11f" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>`;
}

// a small friend spark (part of «التيار»)
export function miniSpark(cls = '') {
  return `<g class="mini ${cls}"><circle r="15" fill="url(#gGlow)"/><circle r="7" fill="url(#gSpark)" stroke="#e58a00" stroke-width="1.5"/><circle cx="-2.3" cy="-1" r="1.2" fill="${INK}"/><circle cx="2.3" cy="-1" r="1.2" fill="${INK}"/></g>`;
}

// ------------------------------------------------------------------ battery (vertical, + on top)
export function battery(cls = '') {
  return `<g class="battery ${cls}">
    <ellipse cx="0" cy="104" rx="52" ry="10" fill="#000" opacity=".22"/>
    <rect x="-17" y="-106" width="34" height="22" rx="6" fill="url(#gCap)" stroke="#2a2f45" stroke-width="4"/>
    <rect x="-46" y="-90" width="92" height="190" rx="22" fill="url(#gBatt)" stroke="#132056" stroke-width="4.5"/>
    <path d="M-46,-50 V-68 Q-46,-90 -24,-90 H24 Q46,-90 46,-68 V-50 Z" fill="url(#gBattTop)" stroke="#132056" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M7,-22 L-16,18 H1 L-8,54 L19,8 H2 L12,-22 Z" fill="#ffe066" stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"/>
    <rect x="-33" y="-42" width="10" height="128" rx="5" fill="#fff" opacity=".28"/>
    <text x="0" y="-60" class="pole">+</text>
    <text x="0" y="90" class="pole">−</text>
    <g class="batt-glow on-only"><rect x="-56" y="-100" width="112" height="210" rx="30" fill="none" stroke="#ffe066" stroke-width="6" opacity=".7"/></g>
  </g>`;
}

// a small horizontal battery used inside devices / trays
export function batteryMini(cls = '') {
  return `<g class="batt-mini ${cls}">
    <rect x="-44" y="-17" width="80" height="34" rx="10" fill="url(#gBatt)" stroke="#132056" stroke-width="3.5"/>
    <path d="M14,-17 H26 Q36,-17 36,-7 V7 Q36,17 26,17 H14 Z" fill="url(#gBattTop)" stroke="#132056" stroke-width="3.5"/>
    <rect x="36" y="-7" width="8" height="14" rx="3" fill="url(#gCapV)" stroke="#2a2f45" stroke-width="2.5"/>
    <path d="M-10,-9 L-19,3 H-12 L-16,13 L-4,-1 H-11 L-7,-9 Z" fill="#ffe066" stroke="#8a5a00" stroke-width="1.6" stroke-linejoin="round"/>
  </g>`;
}

// ------------------------------------------------------------------ light bulb (glass up, screw base down)
export function bulb(cls = '') {
  let rays = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r1 = 70, r2 = i % 2 ? 92 : 104;
    rays += `<line x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(-38 + Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(-38 + Math.sin(a) * r2).toFixed(1)}"/>`;
  }
  return `<g class="bulb ${cls}">
    <circle class="halo on-only" cx="0" cy="-38" r="150" fill="url(#gHalo)"/>
    <g class="rays on-only" stroke="#ffe066" stroke-width="6" stroke-linecap="round">${rays}</g>
    <path class="glass-off off-only" d="M-24,20 C-24,2 -50,-8 -50,-40 A50,50 0 1 1 50,-40 C50,-8 24,2 24,20 Z" fill="#dcecff" fill-opacity=".55" stroke="#5a6b8c" stroke-width="4"/>
    <path class="glass-on on-only" d="M-24,20 C-24,2 -50,-8 -50,-40 A50,50 0 1 1 50,-40 C50,-8 24,2 24,20 Z" fill="url(#gBulbOn)" stroke="#e0a100" stroke-width="4"/>
    <path class="fil-off off-only" d="M-11,20 V-18 M11,20 V-18 M-11,-18 q4,-11 7,0 q4,-11 8,0 q3,-11 7,0" fill="none" stroke="#7c6a58" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="fil-on on-only" d="M-11,20 V-18 M11,20 V-18 M-11,-18 q4,-11 7,0 q4,-11 8,0 q3,-11 7,0" fill="none" stroke="#fffbe6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="-23" cy="-58" rx="8" ry="16" fill="#fff" opacity=".6" transform="rotate(32 -23 -58)"/>
    <rect x="-26" y="18" width="52" height="36" rx="7" fill="url(#gCap)" stroke="#3a4157" stroke-width="4"/>
    <path d="M-26,30 H26 M-26,42 H26" stroke="#7f879c" stroke-width="3.5"/>
    <path d="M-13,54 H13 L8,66 H-8 Z" fill="#3a4157"/>
  </g>`;
}

// bulb sitting in a holder with two screw terminals (for circuits drawn on boards)
export function lampHolder(cls = '') {
  return `<g class="lamp ${cls}">
    <rect x="-56" y="40" width="112" height="34" rx="12" fill="#2f3a6b" stroke="#141b3d" stroke-width="4"/>
    <circle cx="-40" cy="57" r="9" fill="#e8a25a" stroke="#6b3d12" stroke-width="3"/>
    <circle cx="40" cy="57" r="9" fill="#e8a25a" stroke="#6b3d12" stroke-width="3"/>
    <g transform="translate(0 -22)">${bulb()}</g>
  </g>`;
}

// ------------------------------------------------------------------ switch (knife switch, pivot on the right)
// on: lever lies on the left contact; off: lever lifted. Rotate `.lever` about (70,0).
export function switchArt(cls = '') {
  return `<g class="switch ${cls}">
    <ellipse cx="0" cy="34" rx="112" ry="9" fill="#000" opacity=".2"/>
    <rect x="-112" y="-24" width="224" height="52" rx="17" fill="url(#gSwBase)" stroke="#2b1d5c" stroke-width="4.5"/>
    <rect x="-98" y="-16" width="196" height="8" rx="4" fill="#fff" opacity=".2"/>
    <circle cx="-72" cy="2" r="14" fill="#e8a25a" stroke="#6b3d12" stroke-width="3.5"/>
    <path d="M-80,-6 h16" stroke="#6b3d12" stroke-width="3"/>
    <circle cx="72" cy="2" r="14" fill="#e8a25a" stroke="#6b3d12" stroke-width="3.5"/>
    <g class="lever" transform="rotate(38 72 2)">
      <rect x="-84" y="-7" width="162" height="17" rx="8.5" fill="url(#gCapV)" stroke="#3a4157" stroke-width="3.5"/>
      <circle cx="-92" cy="2" r="19" fill="#ff5d6c" stroke="#7a1f2a" stroke-width="3.5"/>
      <circle cx="-97" cy="-4" r="5" fill="#fff" opacity=".55"/>
    </g>
    <circle cx="72" cy="2" r="6.5" fill="#3a4157"/>
  </g>`;
}

// ------------------------------------------------------------------ flashlight (head on the left)
export function flashlight(cls = '') {
  return `<g class="flashlight ${cls}">
    <path class="beam on-only" d="M-124,-40 L-470,-150 Q-500,0 -470,150 L-124,40 Z" fill="url(#gBeam)"/>
    <ellipse cx="0" cy="40" rx="130" ry="9" fill="#000" opacity=".22"/>
    <rect x="-64" y="-30" width="178" height="60" rx="16" fill="#4767ff" stroke="#15205e" stroke-width="4.5"/>
    <rect x="-52" y="-22" width="150" height="9" rx="4.5" fill="#fff" opacity=".25"/>
    <path d="M-64,-30 L-124,-48 Q-130,0 -124,48 L-64,30 Z" fill="#6d86ff" stroke="#15205e" stroke-width="4.5" stroke-linejoin="round"/>
    <ellipse cx="-124" cy="0" rx="10" ry="47" fill="#e6eeff" stroke="#15205e" stroke-width="4"/>
    <ellipse class="on-only" cx="-124" cy="0" rx="9" ry="44" fill="#fff6c4"/>
    <g class="fl-btn"><rect x="8" y="-46" width="40" height="18" rx="7" fill="#ff5d6c" stroke="#7a1f2a" stroke-width="3.5"/></g>
    <rect x="104" y="-24" width="20" height="48" rx="7" fill="#26339a" stroke="#15205e" stroke-width="4"/>
  </g>`;
}

// ------------------------------------------------------------------ devices for the battery station
export function toyCar(cls = '') {
  const wheel = x => `<g class="wheel" transform="translate(${x} 16)"><g class="spin"><circle r="23" fill="#2b2d42" stroke="#0e0f1a" stroke-width="3.5"/><circle r="10" fill="#cfd6e4"/><path d="M0,-21 V21 M-21,0 H21" stroke="#6a7084" stroke-width="3.5"/></g></g>`;
  return `<g class="toycar ${cls}">
    <ellipse cx="0" cy="42" rx="110" ry="9" fill="#000" opacity=".22"/>
    <g class="car-body">
      <path d="M-104,16 V-16 Q-102,-34 -78,-37 L-46,-40 L-24,-74 Q-18,-82 -2,-82 H52 Q66,-82 74,-70 L92,-40 Q106,-36 106,-20 V16 Z" fill="#ff5d6c" stroke="#5c1420" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M-12,-72 H48 L62,-44 H-28 Z" fill="#bfe8ff" stroke="#5c1420" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M20,-72 V-44" stroke="#5c1420" stroke-width="3.5"/>
      <circle class="headlight" cx="-96" cy="-14" r="8" fill="#fff3b0" stroke="#5c1420" stroke-width="2.5"/>
      <path class="light-cone on-only" d="M-102,-14 L-190,-44 L-190,16 Z" fill="url(#gBeam)"/>
      <rect class="slot-box" x="-14" y="-30" width="70" height="30" rx="8" fill="#5c1420" opacity=".35"/>
      <g class="slot-batt on-only" transform="translate(21 -15) scale(.78)">${batteryMini()}</g>
    </g>
    ${wheel(-58)}${wheel(62)}
  </g>`;
}

export function tvRemote(cls = '') {
  return `<g class="tvremote ${cls}">
    <ellipse cx="-30" cy="104" rx="130" ry="9" fill="#000" opacity=".2"/>
    <g transform="translate(-40 0)">
      <rect x="-118" y="-112" width="236" height="160" rx="18" fill="#2b2d42" stroke="#0e0f1a" stroke-width="4.5"/>
      <rect x="-102" y="-97" width="204" height="128" rx="9" fill="#10121e"/>
      <g class="screen-on on-only">
        <rect x="-102" y="-97" width="204" height="128" rx="9" fill="#7fd6ff"/>
        <path d="M-102,31 L-102,-10 Q-50,-40 0,-8 Q50,-40 102,-12 L102,31 Z" fill="#5fd38d"/>
        <circle class="tv-sun" cx="52" cy="-58" r="20" fill="#ffd23f"/>
        <g class="tv-star"><path d="M-46,-62 l6,12 13,2 -10,9 3,13 -12,-7 -12,7 3,-13 -10,-9 13,-2 Z" fill="#fff" stroke="#ff9f1c" stroke-width="2"/></g>
      </g>
      <path d="M-30,48 L-44,92 M30,48 L44,92" stroke="#2b2d42" stroke-width="8" stroke-linecap="round"/>
    </g>
    <g transform="translate(140 30) rotate(-14)">
      <path class="ir on-only" d="M-6,-104 q6,-10 12,0 M-14,-116 q14,-20 28,0" fill="none" stroke="#ff5d6c" stroke-width="4" stroke-linecap="round"/>
      <rect x="-27" y="-84" width="54" height="160" rx="18" fill="#eef1f8" stroke="#3a4157" stroke-width="4.5"/>
      <circle class="led" cx="0" cy="-68" r="6" fill="#7a2d38"/>
      <circle class="led on-only" cx="0" cy="-68" r="6" fill="#ff5d6c"/>
      <circle cx="0" cy="-38" r="13" fill="#4767ff" stroke="#15205e" stroke-width="3"/>
      <circle cx="-11" cy="-8" r="6" fill="#c3c9d9"/><circle cx="11" cy="-8" r="6" fill="#c3c9d9"/>
      <rect class="slot-box" x="-18" y="14" width="36" height="52" rx="8" fill="#3a4157" opacity=".25"/>
      <g class="slot-batt on-only" transform="translate(0 40) rotate(-90) scale(.58)">${batteryMini()}</g>
    </g>
  </g>`;
}

// ------------------------------------------------------------------ hidden things in the tent
export function storyBook(cls = '') {
  return `<g class="thing ${cls}">
    <path d="M-62,-36 Q-30,-48 0,-34 Q30,-48 62,-36 V40 Q30,28 0,42 Q-30,28 -62,40 Z" fill="#ff8a5c" stroke="#5c2414" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M-52,-28 Q-26,-38 -4,-26 V32 Q-26,22 -52,32 Z" fill="#fff8ea"/><path d="M52,-28 Q26,-38 4,-26 V32 Q26,22 52,32 Z" fill="#fff8ea"/>
    <path d="M0,-34 V42" stroke="#5c2414" stroke-width="4"/>
    <circle cx="-28" cy="-6" r="9" fill="#ffd23f"/><path d="M14,-8 h28 M14,4 h24 M14,16 h28" stroke="#b9a58a" stroke-width="3.5" stroke-linecap="round"/>
  </g>`;
}
export function teddy(cls = '') {
  return `<g class="thing ${cls}">
    <circle cx="-30" cy="-50" r="16" fill="#c98a4b" stroke="#4d2c12" stroke-width="4"/><circle cx="30" cy="-50" r="16" fill="#c98a4b" stroke="#4d2c12" stroke-width="4"/>
    <ellipse cx="0" cy="30" rx="44" ry="40" fill="#c98a4b" stroke="#4d2c12" stroke-width="4"/>
    <ellipse cx="0" cy="34" rx="24" ry="22" fill="#f1cf9f"/>
    <circle cx="0" cy="-26" r="38" fill="#d79a5c" stroke="#4d2c12" stroke-width="4"/>
    <ellipse cx="0" cy="-12" rx="17" ry="13" fill="#f1cf9f"/><ellipse cx="0" cy="-17" rx="7" ry="5" fill="${INK}"/>
    <circle cx="-14" cy="-34" r="5" fill="${INK}"/><circle cx="14" cy="-34" r="5" fill="${INK}"/>
    <path d="M-6,-5 q6,6 12,0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}
export function ball(cls = '') {
  return `<g class="thing ${cls}">
    <circle r="42" fill="#3fd0c9" stroke="#0e4b52" stroke-width="4.5"/>
    <path d="M-42,0 Q0,-26 42,0 M-42,0 Q0,26 42,0" fill="none" stroke="#fff" stroke-width="7"/>
    <path d="M0,-42 Q-20,0 0,42" fill="none" stroke="#ff5d6c" stroke-width="7"/>
    <ellipse cx="-16" cy="-20" rx="9" ry="5" fill="#fff" opacity=".6" transform="rotate(-30 -16 -20)"/>
  </g>`;
}

export function lantern(cls = '') {
  return `<g class="lantern ${cls}">
    <circle class="halo on-only" cx="0" cy="0" r="130" fill="url(#gHalo)"/>
    <path d="M-20,-78 Q0,-104 20,-78" fill="none" stroke="#2b2d42" stroke-width="6" stroke-linecap="round"/>
    <rect x="-36" y="-80" width="72" height="18" rx="7" fill="#ff9f1c" stroke="#5c2a00" stroke-width="4"/>
    <rect x="-30" y="-62" width="60" height="96" rx="14" fill="#cfe6ff" fill-opacity=".45" stroke="#2b2d42" stroke-width="4.5"/>
    <g transform="translate(0 -6) scale(.42)">${bulb()}</g>
    <path d="M-30,-30 H30 M-30,4 H30" stroke="#2b2d42" stroke-width="2" opacity=".35"/>
    <rect x="-40" y="34" width="80" height="22" rx="8" fill="#ff9f1c" stroke="#5c2a00" stroke-width="4"/>
  </g>`;
}

// ------------------------------------------------------------------ wires
// outer insulation + inner shine; `flow` adds the moving current dashes
export function wire(d, {color = 'red', cls = '', id = ''} = {}) {
  const c = color === 'black' ? ['#1f2236', '#4a4f6e'] : color === 'blue' ? ['#1b4fae', '#4f8bff'] : ['#c8322a', '#ff6b5c'];
  return `<g class="wire ${cls}" ${id ? `id="${id}"` : ''}>
    <path d="${d}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 5)"/>
    <path class="w-out" d="${d}" fill="none" stroke="${c[0]}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="w-in" d="${d}" fill="none" stroke="${c[1]}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
    <path class="w-flow" d="${d}" fill="none" stroke="#fff3a0" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 30"/>
  </g>`;
}

// ------------------------------------------------------------------ the second skill of each tool (2-2, 1-2, 4-2, 5-2, 3-2)
// a big horizontal battery, + cap on the right. Flip it by rotating its inner `.flip` group 180°.
export function batteryH(cls = '') {
  return `<g class="battery-h ${cls}"><g class="flip">
    <ellipse cx="0" cy="54" rx="112" ry="9" fill="#000" opacity=".2"/>
    <rect x="-112" y="-44" width="204" height="88" rx="22" fill="url(#gBattH)" stroke="#132056" stroke-width="4.5"/>
    <path d="M48,-44 H70 Q92,-44 92,-22 V22 Q92,44 70,44 H48 Z" fill="url(#gBattTopH)" stroke="#132056" stroke-width="4.5" stroke-linejoin="round"/>
    <rect x="90" y="-17" width="22" height="34" rx="6" fill="url(#gCapV)" stroke="#2a2f45" stroke-width="4"/>
    <path d="M-2,-26 L-22,4 H-8 L-15,30 L9,-2 H-5 L3,-26 Z" fill="#ffe066" stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"/>
    <rect x="-98" y="-32" width="132" height="9" rx="4.5" fill="#fff" opacity=".25"/>
    <text x="70" y="15" class="pole">+</text>
    <text x="-80" y="15" class="pole">−</text>
  </g></g>`;
}

// the open battery compartment of a flashlight: (−) spring on the left, (+) plate on the right, marks above
export function battSlot(cls = '') {
  return `<g class="batt-slot ${cls}">
    <rect x="-160" y="-112" width="320" height="178" rx="28" fill="#4767ff" stroke="#15205e" stroke-width="5"/>
    <rect x="-140" y="-50" width="280" height="102" rx="18" fill="#141a46" stroke="#0b0f2e" stroke-width="4"/>
    <path d="M-136,-30 l10,10 -10,10 10,10 -10,10 10,10 -10,10" fill="none" stroke="#c9ced9" stroke-width="5" stroke-linejoin="round"/>
    <rect x="128" y="-22" width="9" height="44" rx="3" fill="#e8a25a" stroke="#6b3d12" stroke-width="2.5"/>
    <g class="slot-mark"><circle cx="-112" cy="-82" r="22" fill="#141a46" stroke="#fff" stroke-width="3"/><text x="-112" y="-68" class="pole slot-pole">−</text></g>
    <g class="slot-mark"><circle cx="112" cy="-82" r="22" fill="#141a46" stroke="#ffd23f" stroke-width="3"/><text x="112" y="-68" class="pole slot-pole plus">+</text></g>
  </g>`;
}

// a wire cut open: two bare copper ends on the board colour (drawn on top of a full wire)
export function gapArt(vertical = false, bg = '#e6f7ee') {
  const r = vertical ? 'rotate(90)' : '';
  return `<g class="gap" transform="${r}"><rect x="-26" y="-16" width="52" height="32" fill="${bg}"/>
    <rect x="-32" y="-5" width="12" height="10" rx="3" fill="#e8a25a" stroke="#6b3d12" stroke-width="2"/>
    <rect x="20" y="-5" width="12" height="10" rx="3" fill="#e8a25a" stroke="#6b3d12" stroke-width="2"/></g>`;
}

// a wire end with a copper clip (the child drags it to a bulb's connection point)
export function plug(color = 'red') {
  const c = color === 'black' ? '#1f2236' : '#c8322a';
  return `<g class="plug"><circle r="30" fill="#fff" fill-opacity="0"/><rect x="-16" y="-14" width="32" height="28" rx="8" fill="${c}" stroke="#140f3a" stroke-width="3.5"/>
    <rect x="-10" y="-30" width="20" height="18" rx="4" fill="#e8a25a" stroke="#6b3d12" stroke-width="3"/></g>`;
}

// a desk lamp whose plug is out of the socket
function deskLampUnplugged() {
  return `<g><path d="M-60,70 H20" stroke="#5a4a8a" stroke-width="12" stroke-linecap="round"/>
    <path d="M-20,70 V-10 L30,-40" fill="none" stroke="#5a4a8a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10,-62 L70,-30 L52,-4 Z" fill="#ff9f1c" stroke="#5c2a00" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-60,70 Q-90,70 -96,40" fill="none" stroke="#2b2d42" stroke-width="6" stroke-linecap="round"/>
    <rect x="-110" y="18" width="28" height="22" rx="5" fill="#eef1f8" stroke="#3a4157" stroke-width="3.5"/>
    <path d="M-102,18 v-10 M-90,18 v-10" stroke="#e8a25a" stroke-width="4" stroke-linecap="round"/>
    <rect x="-150" y="-50" width="56" height="56" rx="10" fill="#eef1f8" stroke="#3a4157" stroke-width="4"/>
    <circle cx="-130" cy="-22" r="4" fill="#3a4157"/><circle cx="-114" cy="-22" r="4" fill="#3a4157"/></g>`;
}

// a lamp holder with n wires attached to n points (for the «how many points» question)
function lampPoints(n, lit) {
  const xs = n === 1 ? [-40] : n === 2 ? [-40, 40] : [-40, 0, 40];
  const wires = xs.map((x, i) => wire(`M${x},57 V${110 + (i % 2) * 10} H${x < 0 ? x - 30 : x + 30}`, {color: i % 2 ? 'black' : 'red'})).join('');
  const dots = n === 3 ? '<circle cx="0" cy="57" r="9" fill="#e8a25a" stroke="#6b3d12" stroke-width="3"/>' : '';
  return `<svg viewBox="-120 -170 240 310">${wires}${lampHolder(lit ? 'is-on' : '')}${dots}</svg>`;
}

// ------------------------------------------------------------------ small picture icons for question options and cards
export const icon = {
  battRight: `<svg viewBox="-170 -125 340 200">${battSlot()}<g transform="scale(.97)">${batteryH()}</g></svg>`,
  battWrong: `<svg viewBox="-170 -125 340 200">${battSlot()}<g transform="rotate(180) scale(.97)">${batteryH()}</g></svg>`,
  battAny: `<svg viewBox="-170 -125 340 200"><g transform="rotate(-18) scale(.9)">${batteryH()}</g><path d="M-120,-70 A130,90 0 0 1 120,-70" fill="none" stroke="#ff9f1c" stroke-width="9" stroke-linecap="round"/><path d="M120,-70 l-4,-26 M120,-70 l-26,4" stroke="#ff9f1c" stroke-width="9" stroke-linecap="round"/><path d="M120,60 A130,90 0 0 1 -120,60" fill="none" stroke="#ff9f1c" stroke-width="9" stroke-linecap="round"/><path d="M-120,60 l4,26 M-120,60 l26,-4" stroke="#ff9f1c" stroke-width="9" stroke-linecap="round"/></svg>`,
  flOn: `<svg viewBox="-330 -120 470 220">${flashlight('is-on')}<g transform="translate(30 -1) scale(.7)">${batteryMini()}</g></svg>`,
  flNoBatt: `<svg viewBox="-330 -120 470 220">${flashlight('')}<g transform="translate(30 -88) scale(.8)">${batteryMini()}</g><path d="M-10,-118 L70,-58 M70,-118 L-10,-58" stroke="#e5383b" stroke-width="10" stroke-linecap="round"/></svg>`,
  lampUnplug: `<svg viewBox="-170 -90 260 180">${deskLampUnplugged()}</svg>`,
  pts1: lampPoints(1, false),
  pts2: lampPoints(2, true),
  pts3: lampPoints(3, false),
  battery: `<svg viewBox="-70 -120 140 240">${battery()}</svg>`,
  battery: `<svg viewBox="-70 -120 140 240">${battery()}</svg>`,
  bulb: `<svg viewBox="-80 -120 160 200">${bulb()}</svg>`,
  bulbLit: `<svg viewBox="-110 -150 220 240">${bulb('lit')}</svg>`,
  switch: `<svg viewBox="-130 -50 260 100">${switchArt('on').replace('rotate(38 72 2)', 'rotate(0 72 2)')}</svg>`,
  wire: `<svg viewBox="0 0 200 120">${wire('M20,90 C60,10 120,120 180,30')}</svg>`,
  current: `<svg viewBox="0 0 200 120"><g class="flowing">${wire('M20,60 C70,10 130,110 180,60')}</g>
    <g transform="translate(52 40)">${miniSpark()}</g><g transform="translate(100 62)">${miniSpark()}</g><g transform="translate(148 78)">${miniSpark()}</g></svg>`,
  wireColors: `<svg viewBox="0 0 200 120">${wire('M20,30 H180', {color: 'red'})}${wire('M20,62 H180', {color: 'blue'})}${wire('M20,94 H180', {color: 'black'})}</svg>`,
  road: `<svg viewBox="0 0 200 120"><rect x="0" y="34" width="200" height="56" rx="10" fill="#4a4f6e"/><path d="M10,62 H190" stroke="#fff" stroke-width="5" stroke-dasharray="18 14"/><g transform="translate(110 56) scale(.36)">${toyCar('on')}</g></svg>`,
  cloud: `<svg viewBox="0 0 200 120"><path d="M50,92 Q20,92 22,66 Q24,44 50,46 Q56,18 88,20 Q116,20 124,44 Q150,34 166,54 Q186,58 182,78 Q178,94 156,92 Z" fill="#eef3ff" stroke="#8a97b8" stroke-width="4"/></svg>`,
  ball: `<svg viewBox="-60 -60 120 120">${ball()}</svg>`,
  press: `<svg viewBox="-160 -90 300 160">${flashlight('')}<g transform="translate(28 -82)"><path d="M0,0 v26" stroke="#fff" stroke-width="0"/><path d="M-8,-30 q8,-10 16,0 v26 h-16 z" fill="#ffd6b8" stroke="#7a3d1a" stroke-width="3.5" stroke-linejoin="round"/></g></svg>`,
  cut: `<svg viewBox="0 0 200 130">${wire('M10,70 H190')}<g transform="translate(100 64) rotate(-20)"><circle cx="-34" cy="22" r="13" fill="none" stroke="#ff9f1c" stroke-width="7"/><circle cx="-34" cy="-22" r="13" fill="none" stroke="#ff9f1c" stroke-width="7"/><path d="M-22,16 L34,-14 M-22,-16 L34,14" stroke="#9aa3b8" stroke-width="7" stroke-linecap="round"/></g></svg>`,
  broken: `<svg viewBox="-80 -120 160 200">${bulb()}<path d="M-20,-80 l12,22 -16,10 14,26" fill="none" stroke="#24163a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  car: `<svg viewBox="-200 -100 320 160">${toyCar('')}</svg>`,
};

// hearts of the tool cards
export const CARDS = {
  battery: {name: 'البطارية', fn: 'مصدر الطاقة الكهربائية. لها طرفان: موجب (+) وسالب (−)، نطابقهما مع العلامات.', skill: '2-1 · 2-2', icon: 'battery'},
  wire: {name: 'السلك', fn: 'ينقل الكهرباء من مكان إلى آخر. أتتبّعه لأجد أي انفصال (فراغ) فيه.', skill: '3-1 · 3-2', icon: 'wire'},
  current: {name: 'التيار الكهربائي', fn: 'سريان الكهرباء في الأسلاك. يعمل الجهاز عندما يصل إليه التيار من مصدر.', skill: '1-1 · 1-2', icon: 'current'},
  switch: {name: 'المفتاح', fn: 'يشغّل الجهاز ويوقفه. له وضعان: مغلق للتشغيل، ومفتوح للإيقاف.', skill: '4-1 · 4-2', icon: 'switch'},
  bulb: {name: 'المصباح', fn: 'يُصدر الضوء عندما تصل إليه الكهرباء. له نقطتا توصيل.', skill: '5-1 · 5-2', icon: 'bulbLit'},
};
