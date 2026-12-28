// Built-in SVG stickers. Explicit width/height are needed: Firefox can't draw
// an SVG image without an intrinsic size.
const svg = (w: number, h: number, viewBox: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">${body}</svg>`;

export const svgToDataUrl = (markup: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

export const STICKERS: { name: string; svg: string }[] = [
  {
    name: "Pixel sunglasses",
    svg: svg(
      480,
      100,
      "0 0 24 5",
      `<g shape-rendering="crispEdges">
        <rect x="0" y="0" width="24" height="1"/>
        <rect x="1" y="1" width="9" height="2"/><rect x="2" y="3" width="7" height="1"/><rect x="3" y="4" width="5" height="1"/>
        <rect x="14" y="1" width="9" height="2"/><rect x="15" y="3" width="7" height="1"/><rect x="16" y="4" width="5" height="1"/>
        <rect x="10" y="1" width="4" height="1"/>
        <rect x="3" y="1" width="1" height="1" fill="#fff"/><rect x="4" y="2" width="1" height="1" fill="#fff"/>
        <rect x="16" y="1" width="1" height="1" fill="#fff"/><rect x="17" y="2" width="1" height="1" fill="#fff"/>
      </g>`
    ),
  },
  {
    name: "Speech bubble",
    svg: svg(
      400,
      300,
      "0 0 200 150",
      `<path d="M20 10h160a10 10 0 0 1 10 10v80a10 10 0 0 1-10 10h-90l-40 30l8-30h-38a10 10 0 0 1-10-10v-80a10 10 0 0 1 10-10z" fill="#fff" stroke="#000" stroke-width="6" stroke-linejoin="round"/>`
    ),
  },
  {
    name: "Laughing face",
    svg: svg(
      300,
      300,
      "0 0 100 100",
      `<circle cx="50" cy="50" r="45" fill="#FFCC33" stroke="#333" stroke-width="4"/>
       <path d="M28 40q8-10 16 0M56 40q8-10 16 0" stroke="#333" stroke-width="5" fill="none" stroke-linecap="round"/>
       <path d="M25 55h50a25 25 0 0 1-50 0z" fill="#333"/>`
    ),
  },
  {
    name: "Heart",
    svg: svg(
      300,
      300,
      "0 0 24 24",
      `<path d="M12 21C12 21 2 15 2 9C2 6 4.5 4 7 4C9 4 11 5.5 12 7C13 5.5 15 4 17 4C19.5 4 22 6 22 9C22 15 12 21 12 21Z" fill="#e63946" stroke="#3a0d12" stroke-width="1" stroke-linejoin="round"/>`
    ),
  },
  {
    name: "Star",
    svg: svg(
      300,
      300,
      "0 0 24 24",
      `<polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6" fill="#ffd166" stroke="#5c4300" stroke-width="1" stroke-linejoin="round"/>`
    ),
  },
  {
    name: "Arrow",
    svg: svg(
      400,
      160,
      "0 0 100 40",
      `<path d="M2 15h66v-12l30 17l-30 17v-12h-66z" fill="#e63946" stroke="#000" stroke-width="2" stroke-linejoin="round"/>`
    ),
  },
];
