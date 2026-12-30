// Columns are shared as pixels. Even phones with different writing systems,
// typefaces and font rendering receive the same scrolling sign.
const shapes = {
  A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',
  H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'57555',
  O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',T:'72222',U:'55557',
  V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
  0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'74757',
  7:'71222',8:'75757',9:'75717','!':'22202','?':'71202','.':'00002',
  '-':'00700',' ':'00000',"'":'22000'
};
export function lettering(message) {
  const letters = Array.from(message.trim().toUpperCase());
  if (letters.length<=50 && letters.every(c=>Object.hasOwn(shapes,c))) {
    const columns=[];
    for (const char of letters) {
      for (let x=0;x<3;x++) {
        let bits=0;
        for (let y=0;y<5;y++) if (Number(shapes[char][y]) & (4>>x)) bits |= 1<<y;
        columns.push(bits);
      }
      columns.push(0);
    }
    return {message,height:5,columns:Uint8Array.from(columns)};
  }

  // Render entire runs together, so joining scripts stay joined.
  const canvas=document.createElement('canvas');
  canvas.width=704;canvas.height=32;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.font='bold 26px sans-serif';
  g.direction='inherit';
  g.textAlign='left';
  const text=message.trim();
  const metrics=g.measureText(text);
  const width=Math.min(704,Math.max(4,Math.ceil(metrics.width/4)*4));
  g.fillText(text,0,24,width);
  const values=g.getImageData(0,0,width,32).data;
  const columns=new Uint8Array(width/4);
  for (let x=0;x<columns.length;x++) for (let y=0;y<8;y++) {
    let coverage=0;
    for (let dx=0;dx<4;dx++) for (let dy=0;dy<4;dy++)
      coverage+=values[4*((y*4+dy)*width+x*4+dx)+3];
    if (coverage>1000) columns[x]|=1<<y;
  }
  return {message,height:8,columns};
}
