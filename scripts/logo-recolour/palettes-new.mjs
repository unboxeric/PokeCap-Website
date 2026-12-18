import { fromLch, tohex, lch, hex2 } from "./col.mjs";
const L = (h) => lch(hex2(h));
const ramp = (a, b, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); const A = L(a), B = L(b); return tohex(fromLch([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t])); });
// The new palette.
export const P = { dandelion: "#edbd60", shell: "#b6c8df", navy: "#3f49a5", strawberry: "#ab3730", ivory: "#fff8ef", navyDeep: "#1f2464" };
const blue5 = ramp(P.shell, P.navy, 5);
const common = { backdrop: P.ivory };
export const palettes = [
  { key: "1-blue-ramp-dandelion", name: "Blue ramp, dandelion accents", fills: [blue5[0], blue5[1], P.dandelion, blue5[2], P.dandelion, blue5[3], blue5[4]], outline: P.navyDeep, ring: P.navyDeep, ...common },
  { key: "2-shell-dandelion", name: "Shell and dandelion", fills: [P.shell, P.dandelion, P.shell, P.dandelion, P.shell, P.dandelion, P.shell], outline: P.navy, ...common },
  { key: "3-poke-cap", name: "Poke shell, Cap dandelion", fills: [P.shell, P.shell, P.shell, P.shell, P.dandelion, P.dandelion, P.dandelion], outline: P.navy, ...common },
  { key: "4-three-colour", name: "Three-colour pop", fills: [P.shell, P.dandelion, P.strawberry, P.shell, P.dandelion, P.strawberry, P.shell], outline: P.navyDeep, ring: P.navyDeep, ...common },
  { key: "5-red-cap", name: "Poke shell, Cap strawberry", fills: [P.shell, P.shell, P.shell, P.shell, P.strawberry, P.strawberry, P.strawberry], outline: P.navyDeep, ring: P.navyDeep, ...common },
];
