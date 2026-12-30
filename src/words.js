// language-start.js begins the chosen language request before first paint.
// English is a separate module so other languages need only their own pack.
export const pseudo=typeof location!=='undefined' && new URLSearchParams(location.search).get('lang')==='qps';
const pack=pseudo?null:await globalThis.loadoutWords;
const fallback=pack?null:await import('./en.js');
export const t=pack?.words ?? (pseudo?fallback.bracket(fallback.english):fallback.english);
export const locale=pack?.lang ?? 'en';
export const title=locale==='en'?t.brand:t.brand+' · '+t.tagline;
const numbers = new Intl.NumberFormat(locale,{useGrouping:false});
const plurals = new Intl.PluralRules(locale);
// A formatter retains the device zone at construction, even after travel.
export const localClock = () => new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export const date = ms=>new Intl.DateTimeFormat(locale,{
  year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'
}).format(ms);
export const number = n=>numbers.format(n);
export function format(template,values) {
  return template.replace(/\{(\w+)\}/g,(_,slot)=>{
    const value=values[slot];
    return typeof value==='number' ? number(value) : value;
  });
}
export function plural(forms,count,key) {
  const category=plurals.select(count);
  return format(pack?.forms?.[key]?.[category] ?? forms[category] ?? forms.other,{count});
}
