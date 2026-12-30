// A street at dusk. All geometry is drawn locally, including every background
// building. The real focusable window buttons sit above the empty brickwork.
export function street(view,plan) {
  const canvas = view.querySelector('canvas');
  const g = canvas.getContext('2d');
  const W = view.clientWidth, H = view.clientHeight;
  if (!W || !H) return;
  const dpr = Math.min(2,Math.max(1.4,devicePixelRatio));
  canvas.width = Math.round(W*dpr);
  canvas.height = Math.round(H*dpr);
  g.scale(dpr,dpr);
  let seed = 1097;
  const rnd = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
  const u = Math.min(H,W) / 600;
  const box = (x,y,w,h,c) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
  function dot(x,y,r,c) {
    g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fillStyle=c; g.fill();
  }
  function line(c,w,...p) {
    g.beginPath();
    for (let i=0; i<p.length; i+=2) g.lineTo(p[i],p[i+1]);
    g.lineWidth=w; g.strokeStyle=c; g.stroke();
  }
  function path(d,c) { g.fillStyle=c; g.fill(new Path2D(d)); }
  function gradient(y,h,...stops) {
    const shade = g.createLinearGradient(0,y,0,y+h);
    stops.forEach((c,i) => shade.addColorStop(i/(stops.length-1),c));
    return shade;
  }
  function halo(x,y,r,c) {
    const shade = g.createRadialGradient(x,y,0,x,y,r);
    shade.addColorStop(0,c);
    shade.addColorStop(1,c.slice(0,7)+'00');
    dot(x,y,r,shade);
  }
  function local(x,y,k,draw) {
    g.save(); g.translate(x,y); g.scale(k,k); draw(); g.restore();
  }
  function aerial(x,y,k) {
    local(x,y,k,() => {
      line(ink,1.7,0,0,0,-43);
      line(ink,1.4,-10,-39,14,-35);
      line(ink,1.4,-8,-31,6,-29);
      line(ink,1.3,-6,-44,-6,-35,1,-25,9,-33,9,-40);
    });
  }
  const ink = '#251923', ground = H*.885;
  box(0,0,W,H,gradient(0,H*.8,'#512034','#a43650','#f76659','#ffac69'));
  for (let i=0; i<W*H/3700; i++) {
    const x=rnd()*W,y=rnd()*H*.47;
    dot(x,y,u*(.3+rnd()*.9),'#ffebc8ac');
    if(i%8 === 0) local(x,y,u*.58,() => path('M0-7Q0 0 5 0Q0 0 0 7Q0 0-5 0Q0 0 0-7','#ffefcd'));
  }
  const moonX = W*(W < 500 ? .85 : .817), moonY = H*(W < 500 ? .171 : .149);
  halo(moonX,moonY,86*u,'#ff9b653d');
  local(moonX,moonY,u*1.12,() => {
    path('M4-18A19 19 0 1 0 19 9A17 17 0 0 1 4-18','#fff2c6');
    path('M22-24Q22-18 27-18Q22-18 22-12Q22-18 17-18Q22-18 22-24','#ffe7bc');
  });
  for (let i=0; i<18; i++) {
    const x=W*rnd(), y=H*(.22+rnd()*.37);
    local(x,y,u*(.3+rnd()),() => {
      path('M-90 0q12-4 26-4 9-8 24-6 20-17 45-4 19-3 26 7 19-1 28 4l66 3Z','#ffc19e1c');
      box(-40,3,126,1,'#ffc09825');
    });
  }

  // Three layers of roofs and tiny warm windows.
  for (let depth=0; depth<3; depth++) {
    const col = ['#c65552','#92384a','#5d293d'][depth];
    const k = u*(.6+.32*depth);
    for (let x=-10; x<W;) {
      const w=(30+rnd()*67)*k;
      const y=H*(.52+rnd()*.27-depth*.027);
      box(x,y,w,ground-y,col);
      if (rnd()<.6) box(x+w*.27,y-8*k,w*.32,9*k,col);
      if (rnd()<.25) box(x+w*.34,y-27*k,k,28*k,col);
      for (let a=x+4*k; a<x+w-4*k; a+=9*k)
        for (let b=y+5*k; b<ground; b+=12*k)
          if (rnd()>.49) box(a,b,4*k,6*k,rnd()<.56?'#ffeeac76':'#331d3736');
      x+=w;
    }
  }
  function neighbour(flip) {
    g.save();
    if (flip) { g.translate(W,0); g.scale(-1,1); }
    const right = W*(flip ? .132 : .155);
    const y = H*(flip?.51:.4);
    const dark = flip?'#311b29':'#3c2031';
    box(0,y,right,ground-y,dark);
    box(0,y,right+4*u,7*u,ink);
    box(0,y-2*u,right+5*u,2*u,'#80414b');
    box(right-25*u,y-26*u,14*u,26*u,dark);
    box(right-26*u,y-26*u,16*u,3*u,ink);
    aerial(right*.36,y,u*.92);
    for(let j=0; j<6; j++) {
      const b=y+(22+49*j)*u;
      for (let a=right-34*u; a>-20*u; a-=39*u) {
        const on = rnd()<.31;
        box(a,b,20*u,26*u,on?gradient(b,28*u,'#b65246','#ffa86b'):ink);
        if (on) halo(a+10*u,b+14*u,28*u,'#ff955029');
        box(a,b+9*u,20*u,2*u,dark);
        box(a+9*u,b,2*u,26*u,dark);
        box(a-2*u,b+26*u,24*u,2*u,'#582937');
        if (on && rnd()<.7) box(a,b,20*u,14*u,'#21172766');
      }
      box(0,b+36*u,right,2*u,'#21192244');
    }
    box(right-3*u,y,3*u,ground-y,'#ad4b4588');
    g.restore();
  }
  neighbour(false); neighbour(true);
  g.strokeStyle=ink; g.lineWidth=1.1*u;
  for (const i of [0,1]) {
    g.beginPath();g.moveTo(0,H*.33+i*7*u);
    g.quadraticCurveTo(W*.22,H*(.49+i*.017),W*.43,H*.38);
    g.stroke();
    g.beginPath();g.moveTo(W,H*.38-i*6*u);
    g.quadraticCurveTo(W*.84,H*(.51-i*.024),W*.59,H*.385);
    g.stroke();
  }
  box(0,ground,W,H-ground,gradient(ground,H-ground,'#301722','#20151e','#20151e'));
  box(0,ground,W,2*u,'#794043');

  const {cols,rows} = plan;
  const maxW = W*(W < 500 ? .73 : .606);
  const maxH = H*.59;
  const gridW = Math.min(maxW, Math.max(W*.27,cols*maxH/rows*1.28));
  const gridH = Math.min(maxH, Math.max(H*.27,rows*maxW/cols*1.12));
  const w=gridW/cols, h=gridH/rows;
  const padding=Math.min(14*u,w*.33);
  const X=(W-gridW)/2-padding,Y=ground-gridH-H*.055;
  const bw=W-2*X, bh=ground-Y;
  const grid = view.querySelector('#grid');
  Object.assign(grid.style, {
    // Percentages also fit the intervening paint when rotating a phone,
    // before ResizeObserver can rebuild the canvas for its new size.
    left:100*(X+padding)/W+'%', top:100*(Y+H*.015)/H+'%', width:100*gridW/W+'%', height:100*gridH/H+'%',
    gridTemplateColumns:'repeat('+cols+', 1fr)',gridTemplateRows:'repeat('+rows+', 1fr)',
    '--unit':Math.min(w,h)+'px'
  });

  // Water tower, stairwell, aerials and chimney pots.
  const roofK = Math.min(u,bw/300);
  local(X+bw*.285,Y-5*u,roofK,() => {
    for (const x of [-21,-16,16,21]) line(ink,2,x,0,x,-26);
    line(ink,1.5,-21,-2,21,-24,-21,-24,21,-2,-21,-2);
    path('M-25-61L1-74 25-61V-23H-25Z',ink);
    box(-21,-59,42,33,'#422331');
    for(let i=-20;i<21;i+=4) box(i,-58,1.25,32,'#291820');
    for(const y of [-56,-33]) box(-25,y,50,2,ink);
    line('#a44548',1.4,0,-74,25,-61,25,-24);
    line(ink,1.5,32,-1,32,-57,31,-60,27,-60,27,-1);
    for(let i=-55;i<0;i+=5) box(27,i,5,1.4,ink);
  });
  aerial(X+bw*.77,Y-15*u,roofK);
  box(X+bw*.61,Y-25*roofK,bw*.21,26*roofK,'#321e2b');
  box(X+bw*.60,Y-26*roofK,bw*.23,4*roofK,ink);
  for(let i=0;i<5;i++) box(X+bw*.637+i*4*roofK,Y-20*roofK,2*roofK,8*roofK,ink);
  box(X+bw*.47,Y-16*roofK,9*roofK,16*roofK,ink);
  box(X+bw*.465,Y-19*roofK,13*roofK,4*roofK,ink);

  // Brickwork, lintels, cornice and drainpipes.
  box(X,Y,bw,bh,gradient(Y,bh,'#452432','#512637','#392131'));
  const size = 14*u;
  for(let y=Y,n=0; y<ground; y+=size*.42,n++) {
    for(let x=X+n%2*size*.5; x<X+bw-size; x+=size)
      box(x,y,size-1,size*.42-.7,rnd()<.58?'#170f1b17':'#fc71560d');
  }
  for (let i=0; i<=rows; i++) {
    const y=Y+H*.015+i*h;
    box(X,y,bw,Math.min(2*u,h*.08),'#291924a8');
    box(X,y-u,bw,u,'#a64b453d');
  }
  box(X,Y,3*u,bh,'#a54b47'); box(X+bw-5*u,Y,5*u,bh,'#2b1928');
  box(X+bw-4*u,Y,1.5*u,bh,'#894244');
  box(X-6*u,Y-7*u,bw+12*u,8*u,ink);
  box(X-8*u,Y-10*u,bw+16*u,4*u,'#3a1c2b');
  box(X-8*u,Y-10*u,bw+16*u,1.3*u,'#a84b4c');
  box(X,Y,bw,4*u,'#25162984');
  box(X-3*u,ground-H*.014,bw+6*u,H*.014,ink);
  box(X-3*u,ground-H*.014,bw+6*u,1.3*u,'#7f3540');

  // Lamps and people for scale.
  for (const x of [X*.57,W-X*.55]) {
    local(x,ground+4*u,u,()=>{
      box(-2,-87,4,87,ink);
      box(-4,-12,8,12,ink);
      path('M-9-100H9L5-83H-5Z',ink);
      path('M-11-100L0-109 11-100Z',ink);
      path('M-6-98H6L3-86H-3Z','#ffe1a0');
      halo(0,-92,45,'#ff9d365e');
      halo(0,-92,17,'#ffe07685');
    });
  }
  function person(x,k,point) {
    local(x,ground+26*u,k*u,()=>{
      const c='#180f19';
      dot(0,-43,6,c);
      path('M-9-13L-7-32Q-7-38 0-38Q7-38 7-32L9-13Z',c);
      line(c,5,-4,-16,-5,0);line(c,5,4,-16,6,0);
      line(c,4,-6,-32,-10,-18);
      if (point) line(c,4,5,-31,14,-38,20,-50);
      else line(c,4,6,-32,10,-17);
    });
  }
  person(W*.33,.94,true); person(W*.33-19*u,.8,false);
  person(W*.69,.84,false); person(W*.69+16*u,.65,true);
  for (let i=0; i<26; i++) {
    box(rnd()*W,ground+u*(3+rnd()*29),u*(3+rnd()*50),u,'#e7674713');
  }
  // A little dry-ink texture, at the same locations on every redraw.
  for(let i=0; i<22000; i++) box(rnd()*W,rnd()*H,u,u,rnd()<.5?'#fff3d50b':'#33172918');
}
