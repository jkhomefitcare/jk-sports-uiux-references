export default function FakeQR({ value, size = 140 }: { value: string; size?: number }) {
  const n = 21;
  let h = 2166136261;
  for (const c of value) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const cells: boolean[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => false));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      cells[y][x] = (h >>> 0) / 4294967295 > 0.52;
    }
  }
  const finder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const edge = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        cells[oy + y][ox + x] = edge || core;
      }
    for (let i = 0; i < 8; i++) {
      for (const [x, y] of [[ox + i - (ox ? 1 : 0), oy + 7 - (oy ? 8 : 0)], [ox + 7 - (ox ? 8 : 0), oy + i - (oy ? 1 : 0)]]) {
        if (x >= 0 && x < n && y >= 0 && y < n && !(x >= ox && x < ox + 7 && y >= oy && y < oy + 7)) cells[y][x] = false;
      }
    }
  };
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label="Registration QR code" className="rounded-lg bg-white p-1">
      {cells.map((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#1f2a22" /> : null)))}
    </svg>
  );
}
