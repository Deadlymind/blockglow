export const MAX = 24;
export const modes = ['heart','snow','count','draw','text','film'];
export const colours = ['#ff3449','#ff972e','#ffdd51','#42ecb2','#62c5ff','#be89ff','#fff9e4'];
export const defaults = [1,7,3,1,3,1];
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
  if (plan.frames) next.frames = plan.frames.map(() => new Uint8Array(rows*cols));
  for (let i = 0; i < next.paint.length; i++) {
    const [floor, col] = address(next, i);
    if (floor > plan.rows || col > plan.cols) continue;
    const old = at(plan, floor, col);
    next.paint[i] = plan.paint[old];
    next.skip[i] = plan.skip[old];
    plan.frames?.forEach((frame,n) => next.frames[n][i]=frame[old]);
  }
  if (next.skip.every(Boolean)) next.skip.fill(0);
  if (!canCount(next) && ['count','text'].includes(next.mode)) next.mode = 'heart';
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
  if (mode === 'film') return plan.frames[tick%plan.frames.length][i];
  if (mode === 'text') {
    const {height,columns}=plan.sign;
    const scale=Math.max(1,Math.floor(rows/height));
    const top=Math.floor((rows-height*scale)/2);
    const row=Math.floor((y-top)/scale);
    const col=Math.floor(x/scale);
    const width=Math.ceil(cols/scale);
    const index=(col+tick)%(columns.length+width)-width;
    return row>=0 && row<height && (columns[index] & (1<<row)) ? ink : 0;
  }
  if (mode === 'snow') {
    const offset = (x * 17 + x * x * 11 + Math.floor(x / 2)) % 13;
    return ((y + offset - tick) % 6 === 0 || (rows >= 7 && y === rows - 1)) ? ink : 0;
  }
  if (mode === 'count' && (!plan.when || tick<plan.when/500+10)) {
    const n = plan.when ? Math.min(10,Math.ceil((plan.when/500-tick)/2)) : countValue(tick);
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
  if (plan.mode === 'film') return plan.frames.some(frame=>frame[i]);
  if (plan.mode === 'text') {
    const {height,columns}=plan.sign;
    const scale=Math.max(1,Math.floor(plan.rows/height));
    const row=Math.floor((Math.floor(i/plan.cols)-Math.floor((plan.rows-height*scale)/2))/scale);
    return row>=0 && row<height && columns.some(bits=>bits & (1<<row));
  }
  if (plan.mode==='count' && plan.when) {
    for (let t=-20;t<=10;t++) if (pixel(plan,i,plan.when/500+t)) return true;
    return false;
  }
  // Snow reaches every floor. Spark offsets cycle across countdown finales.
  return true;
}

export function invitation(plan) {
  const visible = frame => frame.map((ink,i) => plan.skip[i] ? 0 : ink);
  return encode({...plan,paint:visible(plan.paint),frames:plan.frames?.map(visible)});
}

// Share only the chosen pattern. Each drawing uses three bits per window,
// plus one for the optional absence mask. Dimensions are checked before allocation.
export function encode(plan) {
  const mask = plan.skip.some(Boolean);
  const version = plan.when || ['text','film'].includes(plan.mode) ? 2 : 1;
  const bytes = [version,plan.rows,plan.cols,modes.indexOf(plan.mode),plan.ink,+mask];
  if (version===2) {
    const minutes=(plan.when||0)/60000;
    for (let i=0;i<4;i++) bytes.push((minutes>>>(8*i))&255);
    if (plan.mode==='text') {
      const {message,height,columns}=plan.sign;
      const text=new TextEncoder().encode(message);
      bytes.push(text.length,...text,height,columns.length,...columns);
    }
    if (plan.mode==='film') bytes.push(plan.frames.length);
  }
  let bit=bytes.length*8;
  const write = value => { bytes[bit>>3] |= value << (bit&7); bit++; };
  const frames=plan.mode==='film' ? plan.frames : plan.mode==='draw' ? [plan.paint] : [];
  for (let i=0;i<plan.paint.length;i++) {
    if (mask) write(plan.skip[i]);
    for (const frame of frames) for (let j=0;j<3;j++) write((frame[i]>>j)&1);
  }
  if (version===2) bytes.push(...checksum(bytes));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
}

// A small check for accidental changes to a long invitation.
function checksum(bytes) {
  let a=0,b=0;
  for (const v of bytes) {a=(a+v)%255; b=(b+a)%255;}
  return [a,b];
}

export function decode(str) {
  if (typeof str!=='string' || !str || str.length>1600 || !/^[\w-]+$/.test(str)) return null;
  try {
    const bytes=Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
    const [version,rows,cols,kind,ink,mask]=bytes;
    if (![1,2].includes(version) || !rows || !cols || rows>MAX || cols>MAX ||
        !ink || ink>colours.length || !modes[kind] || mask>1 || (version===1 && kind>3)) return null;
    const mode=modes[kind], size=rows*cols;
    const plan={rows,cols,mode,ink,paint:new Uint8Array(size),skip:new Uint8Array(size)};
    let index=6;
    if (version===2) {
      const minutes=new DataView(bytes.buffer).getUint32(index,true);
      index+=4;
      if (minutes) {
        plan.when=minutes*60000;
        if (plan.when<Date.UTC(2000,0,1) || plan.when>=Date.UTC(2101,0,1)) return null;
      }
      if (mode==='text') {
        const n=bytes[index++];
        const message=new TextDecoder('utf-8',{fatal:true}).decode(bytes.slice(index,index+n));
        index+=n;
        const height=bytes[index++], length=bytes[index++];
        const columns=bytes.slice(index,index+length);
        if (message.length>40 || ![5,8].includes(height) || columns.length!==length || length>200) return null;
        plan.sign={message,height,columns};index+=length;
      }
      if (mode==='film') {
        const count=bytes[index++];
        if (!(count>=1 && count<=5)) return null;
        plan.frames=Array.from({length:count},()=>new Uint8Array(size));
        // Invitations carry the film, not the sender's editor position.
        // A local draft can restore a different frame when unpacked.
        plan.frame=0;
      }
    }
    let bit=index*8;
    const read=()=>(bytes[bit>>3]>>(bit++&7))&1;
    const frames=mode==='film' ? plan.frames : mode==='draw' ? [plan.paint] : [];
    for (let i=0;i<size;i++) {
      if (mask) plan.skip[i]=read();
      for (const frame of frames) for (let j=0;j<3;j++) frame[i]|=read()<<j;
    }
    if ((['count','text'].includes(mode) && !canCount(plan)) || plan.skip.every(Boolean) || encode(plan)!==str) return null;
    return plan;
  } catch {return null;}
}
