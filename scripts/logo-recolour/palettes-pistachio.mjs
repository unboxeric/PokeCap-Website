import { fromLch, tohex, lch, hex2 } from "./col.mjs";
const L = (h) => lch(hex2(h));
const ramp = (a, b, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); const A = L(a), B = L(b); return tohex(fromLch([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t])); });
// Pistachio, Frost, Iced Denim, plus a deep denim for the outline.
export const P = { pistachio: "#b9c255", frost: "#e6f1fa", denim: "#5798d7", deepDenim: "#0b3a62" };
const blue6 = ramp(P.frost, P.denim, 6);
const common = { outline: P.deepDenim, ring: P.deepDenim, backdrop: P.frost };
export const palettes = [
  { key: "1-denim-pistachio", name: "Denim and pistachio", fills: [P.denim, P.pistachio, P.denim, P.pistachio, P.denim, P.pistachio, P.denim], ...common },
  { key: "2-poke-cap", name: "Poke denim, Cap pistachio", fills: [P.denim, P.denim, P.denim, P.denim, P.pistachio, P.pistachio, P.pistachio], ...common },
  { key: "3-denim-ramp", name: "Denim ramp, pistachio accents", fills: [blue6[1], blue6[2], P.pistachio, blue6[3], P.pistachio, blue6[4], blue6[5]], ...common },
  { key: "4-three-colour", name: "Frost, pistachio, denim", fills: [P.frost, P.pistachio, P.denim, P.frost, P.pistachio, P.denim, P.frost], ...common },
  { key: "5-pistachio-poke", name: "Poke pistachio, Cap denim", fills: [P.pistachio, P.pistachio, P.pistachio, P.pistachio, P.denim, P.denim, P.denim], ...common },
];
