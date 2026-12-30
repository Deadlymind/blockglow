// A cutaway street block. The street-facing elevation stays square to the
// viewer so each real button is exactly over its flat, at every density.
export function block(view,plan) {
  const W=view.clientWidth, H=view.clientHeight;
  if (!W || !H) return;
  const canvas=view.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const dpr=Math.min(2,Math.max(1.5,devicePixelRatio));
  canvas.width=Math.round(W*dpr);
  canvas.height=Math.round(H*dpr);
  const unit=Math.min(W/620,H/570), ox=(W-620*unit)/2, oy=(H-570*unit)/2;
  ctx.setTransform(dpr*unit,0,0,dpr*unit,dpr*ox,dpr*oy);
  let seed=941;
  const rand=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
  const dark=document.documentElement.dataset.theme==='dark';
  const ratio=.58;
  function rect(x,y,w,h,c) {
    ctx.fillStyle=c;ctx.fillRect(x,y,w,h);
  }
  function poly(c,...p) {
    ctx.beginPath();
    for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);
    ctx.fillStyle=c;ctx.closePath();ctx.fill();
  }
  function line(x,y,a,b,w,c) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  }
  function oval(x,y,w,h,c) {
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
    ctx.fillStyle=c;ctx.fill();
  }
  function shade(x,y,a,b,...colours) {
    const grad=ctx.createLinearGradient(x,y,a,b);
    colours.forEach((c,i)=>grad.addColorStop(i/(colours.length-1),c));
    return grad;
  }
  const vertical=(y,h,...stops)=>shade(0,y,0,y+h,...stops);
  const flat=(x,y,w,d,c)=>poly(c,x,y,x+d,y-d*ratio,x+w+d,y-d*ratio,x+w,y);
  function cube(x,y,w,h,d,front,side,top) {
    rect(x,y,w,h,front);
    if(d>0) {
      poly(side,x+w-.3,y,x+w+d,y-d*ratio,x+w+d,y+h-d*ratio,x+w-.3,y+h);
      flat(x,y,w,d,top);
    }
  }
  function local(x,y,k,paint) {
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);paint();ctx.restore();
  }
  function light(x,y,r,c) {
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,c);glow.addColorStop(1,'#ffcf7800');
    oval(x,y,r,r,glow);
  }
  function tree(x,y,size) {
    local(x,y,size,()=>{
      oval(6,-1,24,5,'#13253742');
      rect(-2.8,-52,5.6,52,'#5d4138');
      rect(-2.8,-52,1.5,52,'#ab8466');
      line(0,-16,10,-33,2,'#633f31');
      line(0,-23,-11,-37,2,'#815747');
      for(const [dx,dy,r] of [[8,-45,19],[-7,-45,18],[2,-65,18],[-10,-56,16],[-6,-42,17]]){
        oval(dx,dy,r,r*1.12,shade(dx-r*.5,dy-r,dx+r*.8,dy+r,'#9cd4a4','#45957b','#205762'));
      }
      for(let j=0;j<200;j++){
        const a=rand()*Math.PI*2,r=rand()**.5;
        const u=Math.cos(a)*r,v=Math.sin(a)*r;
        oval(23*u,28*v-53,1+rand()*3,1+rand()*3,u+v<-.6?'#c5e9975c':'#11484028');
      }
    });
  }
  function lamp(x,y,k) {
    local(x,y,k,()=>{
      oval(2,0,6,2,'#0c183a48');
      rect(-2,-9,4,9,'#18374a'); rect(-1,-54,2,51,'#152944');
      line(-1,-53,6,-60,2,'#20334b');rect(5,-61,10,2,'#273d55');
      rect(7,-59,8,2,'#fff1ad');light(11,-58,16,'#ffd87c9c');
    });
  }
  function person(x,y,k,coat) {
    local(x,y,k,()=>{
      oval(1,0,4,1.1,'#101d333d');
      line(-.6,-9,-3,0,1.6,'#1b2444');line(.4,-9,2,0,1.5,'#273046');
      line(0,-14,4,-9,1.7,coat);line(-1,-15,-4,-10,1.7,coat);
      rect(-2.4,-15,5,8,coat);oval(0,-17.4,2.2,2.4,'#c48960');oval(-.5,-19,2.4,1.6,'#16192c');
    });
  }
  function car(x,y,k,body) {
    local(x,y,k,()=>{
      oval(3,0,35,6,'#1b24356b');
      const red=body==='#cf3546';
      cube(-33,-14,61,11,9,body,red?'#8b2c38':'#586c87',red?'#ff8678':'#e9eff9');
      poly(body,-23,-14,-12,-25,10,-25,21,-14);
      flat(-12,-25,22,8,red?'#ff8073':'#efefea');
      poly('#2b445f',10,-25,18,-29.6,29,-19,21,-14);
      poly('#152b44',-18,-15,-11,-23,0,-23,0,-15);
      poly('#1c3451',2,-15,2,-23,9,-23,17,-15);
      line(-29,-12,25,-12,1,red?'#ffa28d':'#efefea');
      for(const j of [-20,16]){
        oval(j,-4,6,6,'#202737');oval(j,-4,3,3,'#8798af');
      }
      rect(23,-12,6,3,'#fff3cb');rect(-33,-12,4,4,'#fff4d4');
      light(28,-11,11,'#ffce6e90');
    });
  }

  // Cast shadow, bevelled base, road, markings and paving stones.
  ctx.save();
  ctx.shadowColor=dark?'#000b':'#41598070';
  ctx.shadowBlur=19*unit*dpr;
  ctx.shadowOffsetY=10*unit*dpr;
  flat(26,534,445,114,'#748ca3');
  ctx.restore();
  cube(26,532,445,10,114,'#63758d','#394865','#576984');
  for(let j=0;j<8;j++) flat(47+j*55,518,24,2.7,'#b9c6ce');
  for(let j=0;j<6;j++) flat(76+j*5,530-j*2.9,21,2.8,'#d8dfe4');
  cube(59,509,445,5,81,'#94a6bd','#6d818e','#d3dcdf');
  for(let j=0;j<23;j++)line(59+j*20,509,140+j*20,462,.65,'#b2c3ce');
  for(let j=0;j<6;j++)line(59+j*14,509-j*8.12,504+j*14,509-j*8.12,.65,'#b2c3ce');
  flat(85,496,398,71,'#a6b5c8');
  flat(88,492,393,69,'#93a3b8');
  tree(535,468,1.17);tree(513,467,.89);
  const {rows,cols}=plan,depth=70;
  const gridW=Math.min(354,Math.max(148,360*cols/rows));
  const gridH=Math.min(352,Math.max(122,354*rows/cols));
  const width=gridW+25,x=276-width/2,x2=x+width,y=449-gridH;
  const right=x2+depth;
  const grid=view.querySelector('#grid');
  Object.assign(grid.style,{
    left:(ox+(x+12.5)*unit)+'px',top:(oy+y*unit)+'px',
    width:gridW*unit+'px',height:gridH*unit+'px',
    gridTemplateColumns:'repeat('+cols+',minmax(0,1fr))',
    gridTemplateRows:'repeat('+rows+',minmax(0,1fr))',
    '--unit':Math.min(gridW/cols,gridH/rows)*unit+'px'
  });
  const height=488-y+7;
  const glass=vertical(y-7,height,'#455c79','#26384f','#16263e');
  const side=vertical(y-45,height+35,'#263c58','#1f304a','#172238');
  cube(x,y-7,width,height,depth,glass,side,'#617893');
  // Project vertical mullions and horizontal balcony rails around the corner.
  const dy=gridH/rows;
  for(let j=0;j<=rows;j++) {
    const sy=y+j*dy;
    const band=Math.min(4.2,dy*.13);
    rect(x+1,sy,width-1,band,'#0b17294d');
    rect(x,sy-band,width,band,'#15263b');
    rect(x,sy-band,width,1,'#677d93');
    line(x2,sy,right,sy-depth*ratio,band,'#12223a');
    line(x2,sy-band*.62,right,sy-depth*ratio-band*.62,.8,'#536782');
    if(j<rows) {
      for(let b=0;b<4;b++) {
        const u=7+15*b, left=x2+u, top=sy+dy*.16-u*ratio;
        const pane=rand()>.83?'#59667b':'#0e1f38';
        poly(pane,left,top,left+11,top-11*ratio,left+11,top-11*ratio+dy*.62,left,top+dy*.62);
        line(left,top+dy*.6,left+11,top-11*ratio+dy*.6,.85,'#637387');
      }
    }
  }
  for(let col=0;col<=cols;col++) {
    const cx=x+12.5+gridW*col/cols,w=Math.min(3,gridW/(8*cols));
    rect(cx-w/2,y,w,gridH,'#60728b70');
  }
  for (const offset of [0,width-9]) {
    rect(x+offset,y-9,9,gridH+14,shade(x+offset,0,x+offset+9,0,'#607897','#394e69'));
    rect(x+offset,y-9,1.5,gridH+14,'#bdcbdc8a');
  }
  // Light-catching vertical fins on the shaded side.
  for(let j=0;j<5;j++) {
    const offset=3+j*15;
    rect(x2+offset,y-7-offset*ratio,2,height,'#445a72');
    rect(x2+offset+2,y-7-(offset+2)*ratio,2,height,'#14283c');
  }
  // Recessed ground-floor lobby with lit awning.
  rect(x-2,451,width+4,6,'#8095af');
  line(x2+2,454,right+2,454-depth*ratio,5,'#4b637f');
  rect(x,457,width,31,vertical(457,31,'#0a172a','#293c54'));
  for(let j=x+6;j<x2-15;j+=16) rect(j,459,10,27,'#455870');
  const entrance=x+width*.5;
  rect(entrance-30,457,60,31,vertical(457,31,'#c96d49','#ffca81'));
  for(const u of [-31,-17,0,16,29]) rect(entrance+u,457,2.5,31,'#26324a');
  cube(entrance-42,457,74,4,6,'#202e4b','#19324b','#728caa');
  rect(entrance-41,461,70,1,'#ffeba2');
  light(entrance,469,35,'#ffad503d');
  for (const side of [x+4,x2-34]) {
    flat(side-1,493,31,6,'#19334255');
    cube(side,486,26,6,4,'#717f93','#3f5371','#59705e');
    for(let n=0;n<9;n++)oval(side+3+n*2.6,485-rand()*3,3,3+rand()*2,'#36846b');
  }
  // Rooftop plant room, solar panels, vents and aerial.
  cube(x-3,y-13,width+6,7,depth,'#8196ad','#526882','#acc1d0');
  flat(x+7,y-16,width-12,58,'#647b96');
  flat(x+10,y-17,width-18,54,'#7c90a5');
  const plant=x+width*.18;
  cube(plant,y-39,54,13,23,'#59718b','#304865','#c3d3e4');
  for(let i=0;i<5;i++)rect(plant+4,y-37+i*2,18,.9,'#182c48');
  cube(plant+15,y-51,14,7,9,'#8495ad','#2b425c','#d5e0e5');
  line(plant+40,y-41,plant+40,y-69,1.9,'#3a526a');
  line(plant+30,y-62,plant+52,y-65,1.8,'#435770');
  line(plant+33,y-57,plant+48,y-59,1.8,'#435770');
  for(let n=0;n<Math.floor((width-125)/49);n++){
    const px=plant+79+n*41;
    flat(px+1,y-21,37,25,'#405773');
    poly('#3b5278',px,y-23,px+20,y-40,px+57,y-40,px+37,y-23);
    for(let j=0;j<=4;j++)line(px+j*9.25,y-23,px+20+j*9.25,y-40,.65,'#c5def5');
    for(let j=0;j<=3;j++)line(px+j*6.67,y-23-j*5.67,px+37+j*6.67,y-23-j*5.67,.65,'#c5def5');
  }
  for(let j=0;j<2;j++){
    const vent=x2+9+j*14;
    cube(vent,y-49,8,13,6,'#aec0cd','#405574','#dfebf8');
    rect(vent,y-47,8,2,'#687b93');
  }
  // Small everyday objects give the model its scale.
  tree(76,494,1.24);
  tree(94,499,.78);
  tree(505,483,1.1);
  tree(484,496,.82);
  lamp(124,505,.98);lamp(425,503,.92);
  person(entrance-27,499,1.2,'#f05350');person(entrance-17,498,1.1,'#eef3f5');
  person(385,504,1,'#24324c');
  car(185,526,.95,'#cf3546');
  car(362,517,.74,'#b0becc');
}
