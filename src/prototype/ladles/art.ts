import { escape } from "./story.ts"

const HAND = `font-family="'Brush Script MT', 'Segoe Script', cursive" font-style="italic"`

export const bun = (name: string) => `
<svg viewBox="0 0 120 80" role="img" aria-label="En kanelbulle i bryggeripapper med ditt namn på">
  <rect x="8" y="10" width="104" height="62" rx="3" fill="#c9a877"/>
  <rect x="8" y="10" width="104" height="62" rx="3" fill="none" stroke="#7a5a32" stroke-width="2"/>
  <circle cx="92" cy="26" r="9" fill="none" stroke="#9c3c2c" stroke-width="1.5"/>
  <text x="92" y="29" font-size="6" text-anchor="middle" fill="#9c3c2c" font-family="serif">HB</text>
  <text x="18" y="24" font-size="6" fill="#7a5a32" font-family="serif" letter-spacing="1">HORNSTULLS BRYGGERI</text>
  <text x="60" y="54" font-size="15" text-anchor="middle" fill="#2b2a4c" ${HAND}>${escape(name)}</text>
  <path d="M30 60 Q60 64 90 60" stroke="#2b2a4c" stroke-width="0.8" fill="none"/>
</svg>`

const foot = (x: number, y: number, toes: number) => {
  const toe = Array.from({ length: toes }, (_, index) => {
    const spread = (index - (toes - 1) / 2) * 1.9
    return `<circle cx="${x - 8 + Math.abs(spread) * 0.3}" cy="${y + spread}" r="1.1"/>`
  }).join("")
  return `<g fill="#e8f4ff" stroke="#9fc4d4" stroke-width="0.4"><ellipse cx="${x - 2}" cy="${y}" rx="4.5" ry="3"/><ellipse cx="${x + 4.5}" cy="${y}" rx="2.8" ry="2.2"/>${toe}</g>`
}

const clog = (x: number, y: number, left: boolean) =>
  `<g fill="#f4f6f8" stroke="#9fc4d4" stroke-width="0.4"><rect x="${x - 8}" y="${y - 3.5}" width="16" height="7" rx="3"/><rect x="${left ? x + 5 : x - 8}" y="${y - 3}" width="3" height="6" fill="#c7dce6"/></g>`

export const prints = `
<svg viewBox="0 0 160 90" role="img" aria-label="Frusna fotspår på däcket fram till stegen">
  <rect width="160" height="90" fill="#5a3c28"/>
  ${[0, 1, 2, 3, 4, 5].map((index) => `<rect y="${index * 15}" width="160" height="1" fill="#3e2a1c"/>`).join("")}
  <rect x="4" y="6" width="3" height="80" fill="#c9d2da"/><rect x="16" y="6" width="3" height="80" fill="#c9d2da"/>
  ${[14, 30, 46, 62, 78].map((y) => `<rect x="4" y="${y}" width="15" height="2" fill="#c9d2da"/>`).join("")}
  ${[34, 64, 94, 124].map((x, index) => foot(x, index % 2 ? 22 : 16, index % 2 ? 5 : 4)).join("")}
  ${[40, 72, 104, 136].map((x, index) => clog(x, index % 2 ? 46 : 40, true)).join("")}
  ${[46, 78, 110, 142].map((x, index) => clog(x, index % 2 ? 70 : 64, false)).join("")}
  <text x="24" y="86" font-size="6" fill="#e8f4ff" font-family="sans-serif">stegen</text>
</svg>`

const LEDGER_LINES = [
  ["19:00", "Lund. Tre skopor."],
  ["19:20", "Kullberg. Två skopor. Pratar."],
  ["19:40", "Mäkelä. Fyra skopor. Tiger."],
  ["20:00", "Strand. Inga skopor."],
  ["21:00", "Lund. Tre."],
  ["21:45", "Övning genomförd. Allt i ordning."],
]

export const ledger = `
<svg viewBox="0 0 160 100" role="img" aria-label="En sida ur sällskapets liggare">
  <rect width="160" height="100" fill="#f1e7cf"/>
  <rect x="0" y="0" width="160" height="12" fill="#2b3d66"/>
  <text x="80" y="8.5" font-size="6" fill="#f1e7cf" text-anchor="middle" font-family="serif" letter-spacing="1">HORNSTULLS BADSÄLLSKAP · LIGGARE</text>
  <text x="10" y="22" font-size="5.5" fill="#6a5a40" font-family="serif">Torsdagen den 25 november 1943</text>
  ${LEDGER_LINES.map(
    ([time, text], index) =>
      `<line x1="8" x2="152" y1="${34 + index * 11}" y2="${34 + index * 11}" stroke="#d2c4a2" stroke-width="0.5"/><text x="10" y="${32 + index * 11}" font-size="6" fill="#2a2118" font-family="'Courier Prime', monospace">${time}</text><text x="34" y="${32 + index * 11}" font-size="7" fill="${index === 5 ? "#1c2a50" : "#2a2118"}" ${HAND}>${text}</text>`,
  ).join("")}
  <text x="148" y="96" font-size="7" fill="#1c2a50" text-anchor="end" ${HAND}>S. K.</text>
</svg>`

export const POEM_LINES = [
  "Till fröken S.",
  "När du sjunger på Albatross",
  "slutar jag räkna.",
  "Jag, som räknar allt:",
  "öl, ören, torsdagar.",
  "Hundrafyrtiotre torsdagar",
  "har jag inte vågat.",
  "Den hundrafyrtiofjärde",
  "tar jag tre skopor",
  "och tänker på dig.",
]

export const poem = `
<svg viewBox="0 0 120 130" role="img" aria-label="En dikt i prydlig handstil">
  <rect x="4" y="4" width="112" height="122" fill="#f4eedc"/>
  <path d="M4 44 H116 M4 86 H116" stroke="#e0d6bc" stroke-width="0.8"/>
  ${POEM_LINES.map(
    (line, index) =>
      `<text x="${index === 0 ? 12 : 16}" y="${18 + index * 11}" font-size="${index === 0 ? 8 : 7}" fill="#2b2a4c" ${HAND}>${line}</text>`,
  ).join("")}
</svg>`

export const hands = (name: string) => `
<svg viewBox="0 0 160 90" role="img" aria-label="Två handstilar sida vid sida">
  <rect x="2" y="4" width="76" height="82" fill="#c9a877"/>
  <rect x="82" y="4" width="76" height="82" fill="#f4eedc"/>
  <text x="40" y="16" font-size="5" fill="#7a5a32" text-anchor="middle" font-family="serif" letter-spacing="0.6">BULLPAPPRET</text>
  <text x="120" y="16" font-size="5" fill="#8a7a5a" text-anchor="middle" font-family="serif" letter-spacing="0.6">DIKTEN</text>
  <text x="40" y="50" font-size="14" fill="#2b2a4c" text-anchor="middle" ${HAND}>${escape(name)}</text>
  <text x="120" y="50" font-size="14" fill="#2b2a4c" text-anchor="middle" ${HAND}>fröken S.</text>
  <circle cx="40" cy="44" r="16" fill="none" stroke="#9c3c2c" stroke-width="0.8" stroke-dasharray="2 2"/>
  <circle cx="120" cy="44" r="16" fill="none" stroke="#9c3c2c" stroke-width="0.8" stroke-dasharray="2 2"/>
  <text x="80" y="78" font-size="6" fill="#2a2118" text-anchor="middle" font-family="serif">samma lutning · samma öglor</text>
</svg>`

const MORSE = [
  { code: "·−−−−", letter: "1" },
  { code: "·−−−−", letter: "1" },
  { code: "−−−·", letter: "Ö" },
  { code: "···−", letter: "V" },
  { code: "·", letter: "E" },
  { code: "·−·", letter: "R" },
]

export const scarf = (shown: number) => {
  const cells = MORSE.map(({ code, letter }, index) => {
    const x = 8 + index * 25 + (index >= 2 ? 6 : 0)
    const marks = [...code]
      .map((mark, at) =>
        mark === "·"
          ? `<rect x="${x + 2}" y="${18 + at * 8}" width="4" height="4" fill="#f4f1e8"/>`
          : `<rect x="${x}" y="${17 + at * 8}" width="16" height="5" fill="#3d5a9a"/>`,
      )
      .join("")
    const label =
      index < shown
        ? `<text x="${x + 8}" y="72" font-size="11" fill="#2a2118" text-anchor="middle" font-family="'Courier Prime', monospace" font-weight="700">${letter}</text>`
        : `<text x="${x + 8}" y="72" font-size="9" fill="#a89a80" text-anchor="middle" font-family="'Courier Prime', monospace">?</text>`
    return `<rect x="${x - 2}" y="12" width="22" height="46" fill="#7c6a8a"/>${marks}${label}`
  }).join("")
  return `
<svg viewBox="0 0 170 84" role="img" aria-label="Agdas halsduk, läst som morse">
  <rect width="170" height="84" fill="#efe4cc"/>
  ${cells}
  <text x="85" y="82" font-size="5" fill="#6a5a40" text-anchor="middle" font-family="serif">rät = kort · avig = lång</text>
</svg>`
}

export const clogs = `
<svg viewBox="0 0 140 80" role="img" aria-label="Ett par träskor med is i sulorna, storlek 46">
  <rect width="140" height="80" fill="#4c3220"/>
  ${[0, 1, 2, 3].map((index) => `<rect x="${8 + index * 32}" y="10" width="26" height="60" rx="2" fill="#3c2618"/>`).join("")}
  <g transform="translate(76 14)">
    <rect width="22" height="52" rx="8" fill="#a8743f"/>
    <rect x="3" y="6" width="16" height="40" rx="6" fill="#8a5c30"/>
    <text x="11" y="30" font-size="9" fill="#f4f1e8" text-anchor="middle" font-family="'Courier Prime', monospace" font-weight="700">46</text>
    <path d="M3 40 l4 -3 l3 4 l4 -3 l4 3" stroke="#e8f4ff" stroke-width="2" fill="none"/>
    <path d="M4 12 l5 2 l4 -2 l5 2" stroke="#e8f4ff" stroke-width="1.5" fill="none"/>
  </g>
  <g transform="translate(104 14)">
    <rect width="22" height="52" rx="8" fill="#a8743f"/>
    <rect x="3" y="6" width="16" height="40" rx="6" fill="#8a5c30"/>
    <text x="11" y="30" font-size="9" fill="#f4f1e8" text-anchor="middle" font-family="'Courier Prime', monospace" font-weight="700">46</text>
    <path d="M3 38 l4 3 l3 -4 l4 3 l4 -3" stroke="#e8f4ff" stroke-width="2" fill="none"/>
  </g>
  ${[0, 1].map((index) => `<g transform="translate(${12 + index * 32} 20)"><rect width="18" height="44" rx="7" fill="#9a6a3a"/><text x="9" y="26" font-size="7" fill="#e8dcc0" text-anchor="middle" font-family="'Courier Prime', monospace">${index ? 41 : 38}</text></g>`).join("")}
</svg>`
