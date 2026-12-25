/**
 * Paints each button like the back of a lorry: borders, petals, scallops and
 * stripes, all drawn here. The middle stays one flat colour so words stay easy
 * to read. The picture is then cut into blocks (see buttons.ts).
 */
export interface Paint { base: string; ink: string; side: string; trim: string; dot: string; art: 'lorry' | 'sari' | 'breaker' | 'pothole' | 'horn' | 'chaos' | 'board' | 'kite' }

const cream = '#fff3dc', rose = '#f0336b', sun = '#ffb01f', leaf = '#12945f', sky = '#35c4e8', night = '#0b1d2a';

export const paints: Record<string, Paint> = {
  lorry: { base: sun, ink: '#241203', side: '#a34a08', trim: '#0f6f74', dot: cream, art: 'lorry' },
  sari: { base: '#ff5c86', ink: '#2b0212', side: '#8c1440', trim: '#6b0f3c', dot: '#ffd23f', art: 'sari' },
  horn: { base: '#ffd23f', ink: '#241203', side: '#a86a00', trim: rose, dot: cream, art: 'horn' },
  chaos: { base: '#ff5230', ink: '#260500', side: '#8f1c06', trim: '#ffd23f', dot: night, art: 'chaos' },
  breaker: { base: '#ffc61a', ink: '#1d1503', side: '#8f6500', trim: '#1b1719', dot: cream, art: 'breaker' },
  pothole: { base: '#c79bff', ink: '#1a0830', side: '#5a3590', trim: '#2b1845', dot: '#f3e6ff', art: 'pothole' },
  jump: { base: '#5fe0a0', ink: '#032314', side: '#0f7a4a', trim: leaf, dot: '#fff3dc', art: 'kite' },
  boost: { base: '#b6f03c', ink: '#1a0a33', side: '#4c7a08', trim: '#4a1a8c', dot: '#ffd23f', art: 'kite' },
  board: { base: '#7fe3f5', ink: '#04222c', side: '#17647a', trim: '#0f4c63', dot: '#ffd23f', art: 'board' },
};

export function paint(c: CanvasRenderingContext2D, w: number, h: number, p: Paint) {
  const round = (x: number, y: number, a: number, b: number, r: number) => { c.beginPath(); c.roundRect(x, y, a, b, r); };
  const petal = (x: number, y: number, r: number, n: number, col: string, mid: string) => {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.27, a, 0, 7); c.fill();
    }
    c.fillStyle = mid; c.beginPath(); c.arc(x, y, r * 0.3, 0, 7); c.fill();
  };
  const edge = Math.min(9, h * 0.14);
  c.fillStyle = p.base; c.fillRect(0, 0, w, h);
  if (p.art === 'breaker') {
    // Warning stripes top and bottom, like the paint on the hump itself.
    c.save(); c.beginPath(); c.rect(0, 0, w, edge); c.rect(0, h - edge, w, edge); c.clip();
    c.fillStyle = p.trim;
    for (let x = -h; x < w + h; x += 18) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 9, h); c.lineTo(x + 9 + edge * 1.6, 0); c.lineTo(x + edge * 1.6, 0); c.fill(); }
    c.restore();
    return;
  }
  if (p.art === 'pothole') {
    c.strokeStyle = p.trim; c.lineWidth = 2; c.globalAlpha = 0.55;
    // Cracks run in from the corners and stop before the words.
    for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) {
      c.beginPath(); c.moveTo(x, y + sy * 9); c.lineTo(x + sx * 8, y + sy * 7); c.lineTo(x + sx * 13, y + sy * 12); c.moveTo(x + sx * 12, y); c.lineTo(x + sx * 11, y + sy * 6); c.lineTo(x + sx * 20, y + sy * 5); c.stroke();
    }
    c.globalAlpha = 1;
    return;
  }
  // Border band with a running pattern.
  c.fillStyle = p.trim; c.fillRect(0, 0, w, h);
  c.fillStyle = p.base; round(edge, edge, w - edge * 2, h - edge * 2, 7); c.fill();
  const n = Math.max(4, Math.round(w / 13)), m = Math.max(2, Math.round(h / 13));
  c.fillStyle = p.dot;
  const spot = (x: number, y: number, i: number) => {
    c.beginPath();
    if (p.art === 'lorry' || p.art === 'chaos') { const s = edge * 0.34; c.moveTo(x, y - s); c.lineTo(x + s * 1.25, y); c.lineTo(x, y + s); c.lineTo(x - s * 1.25, y); }
    else if (p.art === 'sari') c.arc(x, y, edge * (i % 2 ? 0.17 : 0.3), 0, 7);
    else c.arc(x, y, edge * 0.24, 0, 7);
    c.fill();
  };
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * w; spot(x, edge / 2, i); spot(x, h - edge / 2, i); }
  for (let i = 1; i < m - 1; i++) { const y = ((i + 0.5) / m) * h; spot(edge / 2, y, i); spot(w - edge / 2, y, i); }
  if (p.art === 'lorry' && h > 64) {
    petal(w, h, 27, 12, rose, cream); petal(w, h, 15, 10, p.trim, p.dot);
  }
  if (p.art === 'sari' && h > 64) {
    // Temple border: a row of small triangles along the foot.
    c.fillStyle = p.trim;
    for (let x = edge; x < w - edge; x += 12) { c.beginPath(); c.moveTo(x, h - edge); c.lineTo(x + 6, h - edge - 8); c.lineTo(x + 12, h - edge); c.fill(); }
  }
}
