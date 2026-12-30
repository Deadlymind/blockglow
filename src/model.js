export const MAX = 24;
export const modes = ['heart','snow','count','draw'];
export const colours = ['#ff3449','#ff972e','#ffdd51','#42ecb2','#62c5ff','#be89ff','#fff9e4'];
export const defaults = [1,7,3,1];
export const fresh = () => ({
  rows: 9, cols: 9, mode: 'heart', ink: 1,
  paint: new Uint8Array(81), skip: new Uint8Array(81)
});

// Positions are numbered from the pavement up and from the viewer's left.
export function at(plan, floor, column) {
  return (plan.rows - floor) * plan.cols + column - 1;
}
export function address(plan, i) {
  return [plan.rows - Math.floor(i / plan.cols), i % plan.cols + 1];
}

export function resize(plan, rows, cols) {
  const next = { ...plan, rows, cols, paint: new Uint8Array(rows * cols), skip: new Uint8Array(rows * cols) };
  for (let i = 0; i < next.paint.length; i++) {
    const [floor, col] = address(next, i);
    if (floor > plan.rows || col > plan.cols) continue;
    const old = at(plan, floor, col);
    next.paint[i] = plan.paint[old];
    next.skip[i] = plan.skip[old];
  }
  if (next.skip.every(Boolean)) next.skip.fill(0);
  if (!canCount(next) && next.mode === 'count') next.mode = 'heart';
  return next;
}
export const canCount = p => p.rows >= 5 && p.cols >= 5;

const heart = [
  '.XX...XX.', 'XXXX.XXXX','XXXXXXXXX','XXXXXXXXX',
  '.XXXXXXX.','..XXXXX..','...XXX...','....X....'
];
const digits = [
  [7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],
  [7,4,7,1,7],[7,4,7,5,7],[7,1,2,2,2],[7,5,7,5,7],[7,5,7,1,7]
];
export const countValue = tick => 10 - Math.floor((tick % 30) / 2);
function numeral(cols, rows, x, y, value) {
  const width = value === 10 ? 5 : 3;
  const scale = Math.min(Math.floor(rows / 5), Math.floor(cols / width));
  const u = Math.floor((x - Math.floor((cols - scale * width) / 2)) / scale);
  const v = Math.floor((y - Math.floor((rows - scale * 5) / 2)) / scale);
  if (u < 0 || v < 0 || u >= width || v >= 5) return false;
  if (value === 10 && u < 2) return u === 0;
  return digits[value % 10][v] & (1 << (width - 1 - u));
}

// All modes are pure functions of one common half-second tick.
export function pixel(plan, i, tick) {
  const { cols, rows, ink, mode } = plan;
  if (plan.skip[i]) return 0;
  const x = i % cols, y = Math.floor(i / cols);
  if (mode === 'draw') return plan.paint[i];
  if (mode === 'snow') {
    const offset = (x * 17 + x * x * 11 + Math.floor(x / 2)) % 13;
    return ((y + offset - tick) % 6 === 0 || (rows >= 7 && y === rows - 1)) ? ink : 0;
  }
  if (mode === 'count') {
    const n = countValue(tick);
    if (n > 0) return numeral(cols,rows,x,y,n) ? ink : 0;
    const spark = (x * 3 + y * 7 + tick + x * y) % 11;
    return spark < 5 ? 1 + (spark + x + y) % colours.length : 0;
  }
  if (cols < 3 || rows < 3) return ink;
  const height = rows > 8 ? Math.floor(rows * 8 / 9) : rows;
  const y0 = Math.floor((rows - height) / 2);
  if (y < y0 || y >= y0 + height) return 0;
  const v = Math.round((y - y0) * 7 / (height - 1));
  const u = Math.round(x * 8 / (cols - 1));
  if (v === 0 && cols <= 5) return x === 0 || x === cols - 1 ? ink : 0;
  const centre = Math.abs(2*x - (cols - 1)) <= 1;
  return (v === 7 ? centre : heart[v][u] === 'X' || (v > 1 && centre)) ? ink : 0;
}

export function light(plan, i, tick) {
  const index = pixel(plan, i, tick);
  if (!index) return '#000000';
  const colour = colours[index - 1];
  if (plan.mode !== 'heart' || tick % 4 !== 3) return colour;
  const channel = n => Math.round(parseInt(colour.slice(n,n+2),16) * .84).toString(16).padStart(2,'0');
  return '#' + channel(1) + channel(3) + channel(5);
}

export function canLight(plan,i) {
  if (plan.skip[i]) return false;
  if (plan.mode === 'draw') return !!plan.paint[i];
  if (plan.mode === 'heart') return !!pixel(plan,i,0);
  // Snow reaches every floor. Spark offsets cycle across countdown finales.
  return true;
}

export function invitation(plan) {
  return encode({...plan,paint:plan.paint.map((ink,i) => plan.skip[i] ? 0 : ink)});
}

// Share only the chosen pattern. Each drawing uses three bits per window,
// plus one for the optional absence mask. Dimensions are checked before allocation.
export function encode(plan) {
  const mask = plan.skip.some(Boolean);
  const draw = plan.mode === 'draw';
  const bytes = [1, plan.rows, plan.cols, modes.indexOf(plan.mode), plan.ink, +mask];
  let bit = bytes.length * 8;
  const write = value => { bytes[bit >> 3] |= value << (bit & 7); bit++; };
  for (let i = 0; i < plan.paint.length; i++) {
    if (mask) write(plan.skip[i]);
    if (draw) for (let j = 0; j < 3; ++j) write((plan.paint[i] >> j) & 1);
  }
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
}

export function decode(str) {
  if (!str || str.length > 400 || !/^[\w-]+$/.test(str)) return null;
  try {
    const bytes = Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
    const [version,rows,cols,kind,ink,mask] = bytes;
    if (version !== 1 || !rows || !cols || rows > MAX || cols > MAX ||
      !ink || ink > colours.length || !modes[kind] || mask > 1) return null;
    const mode = modes[kind];
    const size = rows * cols;
    const plan = { rows, cols, mode, ink, paint: new Uint8Array(size), skip: new Uint8Array(size) };
    let bit = 48;
    const read = () => (bytes[bit >> 3] >> (bit++ & 7)) & 1;
    for (let i = 0; i < size; i++) {
      if (mask) plan.skip[i] = read();
      if (mode === 'draw') for (let j = 0; j < 3; ++j) plan.paint[i] |= read() << j;
    }
    if ((mode === 'count' && !canCount(plan)) || plan.skip.every(Boolean) || encode(plan) !== str) return null;
    return plan;
  } catch { return null; }
}
