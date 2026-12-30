export const english = {
  newDesign:'New design', classicDesign:'Classic design', language:'Language', englishName:'English',
  dayMode:'Light mode', nightMode:'Dark mode',
  designNote:'If you change the design with the button at the top, a cookie remembers your choice for a year, in all Loadout apps. It holds nothing else, and changing back deletes it.',
  headline:'Light up your block', intro:'Choose a pattern and invite your neighbours. Each phone lights one window.',
  guestTitle:'Join the show', guestIntro:'Find your window from the street and face your phone outwards.',
  beforeStart:'Before you start',
  brand: 'BlockGlow', tagline: 'One phone in each window.',
  help: 'How it works', close: 'Close', reset: 'Reset', resetTitle: 'Reset your show?',
  resetNote: 'This replaces your design and window choices with the example.',
  cancel: 'Cancel', share: 'Share show', edit: 'Design', join: 'My window',
  street: 'Street view', example: 'Generated example', play: 'Play preview', pause: 'Pause preview',
  clock: 'Check clock again', syncing: 'Syncing…', synced: 'In sync · {time}', unsynced: 'Device time · Retry',
  uncertain: 'Clock sync unavailable. This phone may be out of time with the others.',
  floors: 'Floors', cols: 'Windows per floor', building: 'Building',
  pattern: 'Pattern', palette: 'Light colour', restore: 'Restore all',
  omit: 'Leave windows out', done: 'Done', available: 'Include at least one window.',
  omitted: { one:'{count} window left out', other:'{count} windows left out' },
  excluded: 'Left out', noJoin: 'This window is left out. Pick another one.',
  pickMode: 'Tap a window to leave it out or bring it back.',
  largeDraw: 'Tap to draw or erase. Slide to see more windows.',
  drawMode: 'Tap or drag to draw. Tap the same colour to erase.',
  none: 'No windows light up. Restore a window, draw a light or choose another pattern.',
  undo: 'Undo', zoom: 'Larger windows', returnDraft: 'Open my draft', makeDraft: 'Use as my draft',
  isolated: 'This invitation is separate from your draft. Edits stay in this tab.',
  conflict: 'Your draft changed in another tab. Edits here stay separate until you replace it.',
  unsaved: 'Storage is unavailable. Save a file before leaving this page.',
  download: 'Save file', file: 'Open file', badFile: 'Choose a BlockGlow file smaller than 100 KB.',
  skip:'Go to controls',
  noScript: 'Turn on JavaScript to design or join a show.',
  clear: 'Clear drawing', small: 'Countdown and Text need at least 5 floors and 5 windows per floor.',
  countdown: 'Counts down from 10 every 15 seconds.', number: 'Enter a whole number from 1 to 24.',
  modes: { heart: 'Heart', snow: 'Snow', count: 'Countdown', draw: 'Draw', text:'Text', film:'Film' },
  message:'Message', sampleText:'HAPPY NEW YEAR',
  textTip:'Up to 40 characters. Check that the letters are clear in the preview.',
  filmTip:'Draw a frame, then add a copy and change it. Up to five frames play twice a second.',
  frame:'Frame {index} of {total}', previous:'Previous frame', next:'Next frame',
  addFrame:'Add a copy', removeFrame:'Delete frame', watch:'Play film', editFrame:'Edit frame',
  schedule:'Set a time', eventTime:'Meeting time', target:'Countdown ends at', midnight:'Next midnight',
  noTime:'Remove time', scheduled:'Local time {date}', badTime:'Choose a valid local time between 2001 and 2099.',
  realCount:'The display holds at 10 until the last ten seconds. Sparks and a heart follow.',
  past:'The countdown has ended. Set a new time to run it again.',
  print:'Print stairwell sheet', blankTime:'Meeting time ____________________',
  printTip:'Scan the code. Pick your floor and window as seen from the street. A cross means that window is left out.',
  stair:'The view from the street', joinPrint:'Turn up your brightness, press Start and face the screen out.',
  social:'Turn a building into a light show with one phone in each window.',
  colours: ['Poppy','Tangerine','Sun','Mint','Sky','Lilac','Warm white'],
  less:{rows:'Decrease floors',cols:'Decrease windows per floor',floor:'Decrease floor',column:'Decrease window'},
  more:{rows:'Increase floors',cols:'Increase windows per floor',floor:'Increase floor',column:'Increase window'},
  loc:'Floor {floor} · Window {column}', cell:'Floor {floor} · Window {column} · {state}',
  grid: 'Windows. Move with arrow keys and press Enter to select.',
  fileName:'BlockGlow.blockglow', outMark:'×', seatMark:'✓',
  off: 'Dark', pick: 'Pick your window', joinHint: 'Tap your window in the building or choose its number below.',
  countHint: 'Count floors from the bottom and windows from the left as seen from the street.',
  floor: 'Floor', column: 'Window', start: 'Start', stop: 'Stop the show',
  brightness: 'Turn up your brightness and face the screen out.',
  keep: 'Keep this tab open. Tap the screen or press Esc to stop.',
  sleep: 'If the screen dims, turn off auto-lock on this device.',
  dark: 'This window stays dark in this pattern.',
  wait: 'Waiting for the clock…', invalid: 'This show link is incomplete or invalid. Ask for a fresh link.',
  copy: 'Copy link', copied: 'Link copied', manual: 'Select and copy the link.',
  invite: 'Invite your neighbours', qr: 'Scan this code to join the show',
  shareTip: 'Send everyone the same link. Each person picks their own window.',
  local: 'This local link and QR code only work on this device.',
  instructions: [
    ['Design the show', 'Set the size of the building and choose a pattern. Use Draw for your own picture. Leave out windows where nobody is home.'],
    ['Invite the neighbours', 'Share the link or let people scan the QR code. Changes need a new link.'],
    ['Light up a window', 'Open My window, choose your spot and press Start. Keep the phone facing the street. The picture follows the same clock on every phone.']
  ],
  privacy: 'Privacy', privateText: 'This browser keeps drafts, undo history and your window. BlockGlow receives page, file and clock requests. Files you open stay on your device. Anyone with your link can read the show after the #. That part stays out of server requests. Backups include hidden drawings.',
  accuracy: 'Clock checks use the time on this site. If the check fails or you go offline, you can still play using the device clock.',
  source: 'GitHub', loadout: 'Loadout', missing: '404 · No window here', back: 'Open BlockGlow',
};

export function bracket(value) {
  if (typeof value==='string') return '⟦'+value+'⟧';
  if (Array.isArray(value)) return value.map(bracket);
  return Object.fromEntries(Object.entries(value).map(([key,v]) => [key,bracket(v)]));
}
const pseudo = typeof location!=='undefined' && new URLSearchParams(location.search).get('lang')==='qps';
export const t = pseudo ? bracket(english) : english;
export const locale = typeof document==='undefined' ? 'en' : document.documentElement.lang;
const numbers = new Intl.NumberFormat(locale,{useGrouping:false});
const plurals = new Intl.PluralRules(locale);
const clock = new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const dates = new Intl.DateTimeFormat(locale,{
  year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'
});
export const number = n=>numbers.format(n);
export const time = ms=>clock.format(ms);
export const date = ms=>dates.format(ms);
export function format(template,values) {
  return template.replace(/\{(\w+)\}/g,(_,slot)=>{
    const value=values[slot];
    return typeof value==='number' ? number(value) : value;
  });
}
export function plural(forms,count) {
  return format(forms[plurals.select(count)]||forms.other,{count});
}
