// Retro video-cassette palette, sampled from the reference cover.
export const P = { pink: "#f05c7e", red: "#ef1a12", orange: "#f2410c", yellow: "#f2a408", green: "#0a913b", blue: "#0984a5", cream: "#e9c99c", brown: "#3a201c" };
const common = { outline: P.brown, ring: P.brown, backdrop: P.cream };
export const palettes = [
  { key: "1-rainbow-stripe", name: "Rainbow stripe", fills: [P.pink, P.red, P.orange, P.yellow, P.green, P.blue, P.pink], ...common },
  { key: "2-warm-poke-cool-cap", name: "Warm Poke, cool Cap", fills: [P.red, P.orange, P.yellow, P.pink, P.green, P.blue, P.green], ...common },
  { key: "3-sunset", name: "Sunset", fills: [P.pink, P.red, P.orange, P.yellow, P.orange, P.red, P.pink], ...common },
  { key: "4-red-blue", name: "Poke red, Cap blue", fills: [P.red, P.red, P.red, P.red, P.blue, P.blue, P.blue], ...common },
  { key: "5-cool-orange", name: "Cool with orange accents", fills: [P.blue, P.green, P.orange, P.blue, P.orange, P.green, P.blue], ...common },
];
