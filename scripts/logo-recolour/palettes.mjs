import { fromLch, tohex, lch, hex2 } from "./col.mjs";
const L = (h) => lch(hex2(h));
const ramp = (a, b, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); const A = L(a), B = L(b); return tohex(fromLch([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t])); });
const T = { aqua: "#a6f4fb", bluebell: "#82d7fe", lagoon: "#25b6d3", teal: "#019796", tealDeep: "#017574", caramel: "#cdab72", caramelDeep: "#8a6a36", pine: "#1f5c5c", ink: "#123b3b", cocoa: "#7a4f3d" };
const cool5 = [...ramp(T.aqua, T.lagoon, 3), ...ramp(T.lagoon, T.teal, 3).slice(1)];
const poke4 = ramp(T.aqua, T.lagoon, 4);
const cap3 = [tohex(fromLch([0.82, 0.072, 82])), T.caramel, tohex(fromLch([0.68, 0.085, 78]))];
const cool7 = [...ramp(T.aqua, T.lagoon, 4), ...ramp(T.lagoon, T.teal, 4).slice(1)];
export const palettes = [
  { key: "a-tidied", name: "Tidied", fills: [T.aqua, T.bluebell, T.caramel, T.lagoon, T.caramel, T.aqua, T.teal], outline: T.pine },
  { key: "b-ramp-caramel", name: "Ramp with caramel accents", fills: [cool5[0], cool5[1], T.caramel, cool5[2], T.caramel, cool5[3], cool5[4]], outline: T.pine },
  { key: "c-poke-cap", name: "Poke cool, Cap warm", fills: [...poke4, ...cap3], outline: T.pine },
  { key: "d-all-cool", name: "All cool", fills: cool7, outline: T.pine },
  { key: "e-cocoa-outline", name: "Ramp with a cocoa outline", fills: [cool5[0], cool5[1], T.caramel, cool5[2], T.caramel, cool5[3], cool5[4]], outline: T.cocoa },
];
