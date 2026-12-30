import { encode,decode,fresh } from './model.js';

const latest = 'blockglow-draft-2';
const tab = 'blockglow-tab-2:';
export const pack = (plan,selected = -1) => ({
  show:encode(plan), art:encode({...plan,mode:'draw'}), selected,
  film:plan.frames && plan.mode!=='film' ? encode({...plan,mode:'film'}) : undefined,
  sign:plan.sign && plan.mode!=='text' ? {...plan.sign,columns:[...plan.sign.columns]} : undefined,
  frame:plan.frame
});

export function unpack(record) {
  if (!record || typeof record.show !== 'string' || typeof record.art !== 'string') return null;
  const plan = decode(record.show), art = decode(record.art);
  if (!plan || !art || art.mode !== 'draw' || art.rows !== plan.rows || art.cols !== plan.cols ||
      !art.skip.every((v,i) => plan.skip[i] === v)) return null;
  plan.paint = art.paint;
  if (record.film) {
    const film=decode(record.film);
    if (!film?.frames || film.rows!==plan.rows || film.cols!==plan.cols) return null;
    plan.frames=film.frames;
  }
  if (record.sign) {
    const {message,height,columns}=record.sign;
    if (typeof message!=='string' || message.length>40 || ![5,8].includes(height) ||
        !Array.isArray(columns) || columns.length>200 || columns.some(n=>!Number.isInteger(n)||n<0||n>255)) return null;
    plan.sign={message,height,columns:Uint8Array.from(columns)};
  }
  if (plan.frames) plan.frame=Number.isInteger(record.frame) && plan.frames[record.frame] ? record.frame : 0;
  const i = record.selected;
  return {plan, selected:Number.isInteger(i) && !plan.skip[i] && i>=0 && i<plan.paint.length ? i : -1};
}

// A tab remembers its own working copy. An invitation or stale tab can only
// replace the current local draft by explicit choice, which is itself reversible.
export class Draft {
  read(where,key) {
    try { return JSON.parse(window[where].getItem(key)); }
    catch { this.error=true; return null; }
  }
  current() {
    const saved = this.read('localStorage',latest);
    if (saved && unpack(saved.record)) return saved;
    const legacy = this.read('localStorage','blockglow-draft-1');
    if (Array.isArray(legacy)) {
      const record = {show:legacy[0],art:legacy[1]};
      if (unpack(record)) return {record};
    }
    return {};
  }
  load(hash,localOnly=false) {
    this.error = false;
    const shared = decode(hash);
    this.hash = hash;
    const own = hash ? {} : this.current();
    const working = !localOnly && this.read('sessionStorage',tab+hash);
    const source = unpack(working?.record) ? working : own;
    this.revision = source.revision;
    this.conflict = !hash && this.revision !== own.revision;
    const data = unpack(source.record) || {plan:shared || fresh(),selected:-1};
    if (source.guest == null) {
      const seat = this.read('sessionStorage','window-'+encode(data.plan));
      if (Number.isInteger(seat) && data.plan.skip[seat]===0) data.selected=seat;
    }
    this.record = pack(data.plan,data.selected);
    this.undo = Array.isArray(source.undo) ? source.undo.slice(-40).filter(unpack) : [];
    return {...data, guest:source.guest ?? !!shared, sample:source.sample ?? !(source.record || shared),
      invalid:hash && !shared && !source.record};
  }
  changedElsewhere() {
    if (!this.hash) this.conflict = this.current().revision !== this.revision;
  }
  promote() {
    const old = this.current();
    this.undo.push(old.record || pack(fresh()));
    this.revision = old.revision;
    this.hash = '';
  }
  save(plan,selected,guest,sample,edit,remember) {
    this.error=false;
    if (remember) this.undo.push(this.record);
    this.undo=this.undo.slice(-40);
    this.record=pack(plan,selected);
    const state={record:this.record,sample,undo:this.undo,revision:this.revision};
    if (edit && !this.hash) {
      this.changedElsewhere();
      if (!this.conflict) {
        try {
          state.revision = Date.now()+'-'+Math.random();
          localStorage.setItem(latest,JSON.stringify(state));
          this.revision = state.revision;
        } catch { this.error=true; state.revision=this.revision; }
      }
    }
    try { sessionStorage.setItem(tab+this.hash,JSON.stringify({...state,guest})); }
    catch { this.error=true; }
  }
}
