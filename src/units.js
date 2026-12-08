// Hahmot: ääriviivatyyli (paksut tummat reunat, tasaiset värit). Jokainen asento piirretään
// kerran valmiiksi pieneksi kuvaksi (sprite), ja pelin aikana kuvat vain kopioidaan ruudulle.
const UNITGFX = (() => {
const INK='#1c2433';
function path(g,pts,fill,lw){g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fillStyle=fill;g.fill();if(lw!==0){g.lineJoin='round';g.lineWidth=lw||3;g.strokeStyle=INK;g.stroke()}}
function curve(g,cmds,fill,lw){g.beginPath();let first=1;for(const c of cmds){if(c.length==2){first?g.moveTo(...c):g.lineTo(...c);first=0}else if(c.length==4)g.quadraticCurveTo(...c);else g.bezierCurveTo(...c)}g.closePath();g.fillStyle=fill;g.fill();if(lw!==0){g.lineJoin='round';g.lineWidth=lw||3;g.strokeStyle=INK;g.stroke()}}
function seg(g,x1,y1,x2,y2,col,w){g.lineCap='round';g.strokeStyle=INK;g.lineWidth=w+3;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function ln(g,x1,y1,x2,y2,col,w){g.lineCap='round';g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function dot(g,x,y,r,f,lw){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=f;g.fill();if(lw){g.lineWidth=lw;g.strokeStyle=INK;g.stroke()}}
// jalka: lanne (x,y), polvi, vuohinen, kavio; ph = askeleen vaihe
function leg(g,x,y,ph,hind,col,dark,mv){
  const s=mv?Math.sin(ph):0,lift=mv?Math.max(0,Math.cos(ph))*4:0;
  const kx=x+s*5+(hind?-4:1),ky=hind?-17:-15-lift*.5;
  const fx=x+s*8+(hind?1:2),fy=-4-lift;
  seg(g,x,y,kx,ky,col,hind?8:6);
  seg(g,kx,ky,fx,fy,col,3.6);
  path(g,[fx-2.3,fy,fx+2.3,fy,fx+3.6,fy+4,fx-2.5,fy+4],dark,2);
}
function knight(g,t,o){
  const ban=o.ban,mv=o.mv,TC=o.col,TD=o.dark;
  const coat=ban?'#3a302c':'#9a5b34',coatD=ban?'#221c19':'#6e3d20',mane=ban?'#14110f':INK;
  const ph=t*9,bob=mv?Math.sin(ph*2)*1.2:0,sw=o.atk?Math.max(0,Math.sin(t*7)):0;
  g.save();
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(2,0,36,6,0,0,7);g.fill();
  // kauemmat jalat (tummempi)
  leg(g,-17,-34,ph+Math.PI,true,coatD,mane,mv);leg(g,17,-34,ph,false,coatD,mane,mv);
  g.translate(0,bob);
  g.translate(0,-6);
  // häntä
  const tw=Math.sin(t*4)*3;
  curve(g,[[-27,-43],[-40,-44,-44+tw,-24],[-46+tw,-14,-40+tw,-8],[-42+tw,-16,-37+tw,-14],[-38,-24,-30,-34]],mane,2);
  // runko
  curve(g,[[12,-47],[0,-43,-10,-45],[-24,-49,-30,-40],[-31,-30,-22,-25],[-8,-22,8,-23],[20,-24,27,-34],[28,-42,24,-48]],coat);
  curve(g,[[-24,-28],[-10,-24,8,-25],[18,-26,24,-31],[16,-28,0,-28],[-14,-28,-24,-28]],coatD,0);
  // kaula ja pää
  curve(g,[[6,-45],[10,-66,22,-79],[24,-86,26,-87],[27,-84,29,-81],[32,-79,38,-72],[44,-66,47,-60],[48,-56,45,-55],[41,-54,38,-57],[34,-61,31,-66],[29,-56,27,-43]],coat);
  path(g,[37,-73,40,-69,45,-62,44,-58,41,-63,37,-70],'#f4efe4',0);
  dot(g,32.5,-74,1.5,INK);dot(g,45.5,-57,0.9,INK);
  curve(g,[[31,-66],[28,-58,25,-50],[28,-56,31,-66]],'rgba(0,0,0,.2)',0);
  // harja
  const mw=Math.sin(t*5)*1.5;
  curve(g,[[25,-84],[14,-76,9,-62],[3,-56+mw,6,-48],[0,-52+mw,3,-60],[5,-70+mw,13,-74],[19,-82,25,-84]],mane,2);
  // suitset ja rintaremmi
  ln(g,28,-80,40,-61,'#d9a441',2);ln(g,40,-61,46,-58,'#d9a441',2);ln(g,29,-78,38,-75,'#d9a441',1.6);
  const breast=[[26,-42],[18,-30]];
  g.lineWidth=6;g.strokeStyle=INK;g.beginPath();g.moveTo(26,-43);g.quadraticCurveTo(22,-32,10,-31);g.stroke();
  g.lineWidth=4;g.strokeStyle='#d9a441';g.stroke();
  for(let i=0;i<4;i++){const u=i/3,x=(1-u)*(1-u)*26+2*u*(1-u)*22+u*u*10,y=(1-u)*(1-u)*-43+2*u*(1-u)*-32+u*u*-31;dot(g,x,y,1,'#7a5410')}
  // lähemmät jalat
  g.translate(0,6);leg(g,-20,-34,ph,true,coat,mane,mv);leg(g,15,-34,ph+Math.PI,false,coat,mane,mv);g.translate(0,-6);
  // satulaloimi joukkueen värillä + kultareunus
  curve(g,[[-16,-46],[4,-46],[6,-36,4,-28],[-6,-27,-16,-28],[-18,-38,-16,-46]],TC);
  g.lineWidth=2;g.strokeStyle='#d9a441';g.beginPath();g.moveTo(5,-31);g.quadraticCurveTo(-6,-29,-15.5,-31);g.stroke();
  for(let i=0;i<4;i++)dot(g,-12+i*5,-30.3,.9,'#7a5410');
  curve(g,[[-13,-48],[-4,-45,6,-49],[7,-45,3,-43],[-6,-42,-13,-44]],'#6a3a1a',2);
  // ---- ratsastaja ----
  g.save();g.translate(-3,-47);g.scale(1.3,1.3);
  // viitta
  const cw=Math.sin(t*5);
  curve(g,[[-4,-26],[-16,-24,-22+cw,-14],[-30+cw*2,-10,-34+cw*2,-2],[-26,-5,-22+cw,-1],[-14,-4,-6,-6]],ban?'#5a1a14':TD,2.5);
  // vartalo: haarniska + joukkueen asetakki
  curve(g,[[-6,-27],[6,-28],[8,-18,6,-4],[-6,-3],[-8,-16,-6,-27]],'#a9b4bf');
  if(ban)curve(g,[[-6.5,-27],[6.5,-28],[8,-18,6,-4],[-6,-3],[-8,-16,-6.5,-27]],'#6a2a1e');
  else{curve(g,[[-5,-20],[5,-21],[7,-12,6,-3],[-6,-2],[-7,-11,-5,-20]],TC,2);path(g,[-1,-19,1.5,-19,1.5,-4,-1,-4],'#f0c14b',0);path(g,[-5,-14,6,-14,6,-11.5,-5,-11.5],'#f0c14b',0)}
  ln(g,-6,-6,6,-6.5,'#5a3a1a',2.5);
  // lähempi jalka: reisi eteen, sääri alas, saapas jalustimessa
  const legc=ban?'#4a3a2c':'#a9b4bf';
  seg(g,0,-4,10,-1,legc,6);seg(g,10,-1,9,13,legc,5);
  if(!ban)dot(g,10,-1,2.6,'#d3dbe2',1.5);
  path(g,[6,12,12,12,15,16,6,16],ban?'#2a1c10':'#7d8790',2);
  ln(g,9,2,9,17,'#d9a441',1.2);ln(g,6,17.5,13,17.5,'#d9a441',1.8);
  // pää ja kypärä
  const hx=1,hy=-34;
  dot(g,hx,hy,5.5,ban?'#c08a60':'#e9b48a',2.5);
  if(ban){curve(g,[[hx-7,hy+2],[hx-7,hy-9,hx+1,hy-8],[hx+8,hy-7,hx+7,hy+3],[hx+3,hy-1,hx-7,hy+2]],'#2a1814',2.5);path(g,[hx-1,hy,hx+6,hy,hx+6,hy+4,hx-1,hy+4],'#1a0d0a',0);dot(g,hx+3.5,hy-1.5,.9,'#fff')}
  else{curve(g,[[hx-6.5,hy+1],[hx-6.5,hy-9,hx,hy-9],[hx+6.5,hy-9,hx+6.5,hy-1],[hx+3,hy-1],[hx+3,hy+5],[hx+1.5,hy+5],[hx+1.5,hy-1],[hx-6.5,hy+1]],'#b9c3cc',2.5);
    ln(g,hx-5,hy-6,hx-1,hy-8,'#eef3f7',1.5);path(g,[hx-2,hy-7.5,hx+3,hy-7.5,hx+3,hy-1.5,hx-2,hy-1],'#8d98a3',0);
    curve(g,[[hx,hy-9],[hx-4,hy-16,hx-12+cw,hy-13],[hx-8,hy-12,hx-6+cw,hy-9],[hx-3,hy-11,hx,hy-9]],TC,2);
    path(g,[hx+3.2,hy+1.5,hx+6,hy+1.5,hx+5,hy+5,hx+3.2,hy+4.5],'#5a3a1a',0)}
  // ohjasten käsi
  seg(g,4,-22,10,-14,ban?'#6a2a1e':'#a9b4bf',3.6);dot(g,11,-13.5,2.3,ban?'#c08a60':'#8d98a3',1.5);
  ln(g,11,-13,30.5,-8.5,'#d9a441',1.2);
  // miekkakäsi: nousee ja lyö
  const a=-1.9+sw*1.6, ex=4+Math.cos(a)*8,ey=-24+Math.sin(a)*8;
  seg(g,2,-25,ex,ey,ban?'#6a2a1e':'#a9b4bf',3.8);
  g.save();g.translate(ex,ey);g.rotate(a+0.3);
  if(ban){seg(g,0,0,14,0,'#5a3418',2.6);dot(g,15,0,3.4,'#3a2010',2)}
  else{path(g,[2,-1.6,22,-1.3,25,0,22,1.3,2,1.6],'#e3e9ee',2);ln(g,3,0,21,0,'#9aa5b0',.8);path(g,[0,-4.5,2,-4.5,2,4.5,0,4.5],'#d9a441',1.5);seg(g,-4,0,0,0,'#5a3418',2.2);dot(g,-5,0,1.6,'#d9a441',1)}
  g.restore();dot(g,ex,ey,2.4,ban?'#c08a60':'#8d98a3',1.5);
  g.restore();
  g.restore();
}

const GOLD='#d9a441',STEEL='#b9c3cc',STEEL_D='#8d98a3';
function walkLeg(g,hx,hy,ph,mv,col,boot,far){
  const s=mv?Math.sin(ph):0,lift=mv?Math.max(0,-Math.cos(ph))*3:0;
  const kx=hx+s*5+1.5,ky=hy+9-lift,fx=hx+s*7,fy=-1.5-lift*.6;
  seg(g,hx,hy,kx,ky,far?shade(col):col,5.2);seg(g,kx,ky,fx,fy,far?shade(col):col,4.4);
  path(g,[fx-2.6,fy-3.5,fx+2,fy-3.5,fx+4.6,fy+1.5,fx-2.8,fy+1.5],far?shade(boot):boot,2);
}
function shade(c){const n=parseInt(c.slice(1),16);const f=v=>Math.round(v*.72);return'#'+[(n>>16)&255,(n>>8)&255,n&255].map(f).map(v=>v.toString(16).padStart(2,'0')).join('')}
function foot(g,t,o){
  const k=o.k,ban=o.ban,TC=o.col,TD=o.dark,mv=o.mv,atk=o.atk;
  const ph=t*9,bob=mv?-Math.abs(Math.cos(ph))*1.5:0,sw=atk?Math.max(0,Math.sin(t*7)):0;
  const skin=ban?'#c08a60':'#e9b48a';
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(1,0,13,3.6,0,0,7);g.fill();
  g.save();g.translate(0,bob);
  const pants=ban?'#4a3a2c':k=='vil'?'#7a5a36':'#5a5048',boot=ban?'#2a1c10':k=='vil'?'#5a3818':'#4a2e16';
  const legc=(k=='sword')?STEEL:pants;
  const HIP=-19;
  // kaukaisempi jalka + taempi käsi/varusteet
  walkLeg(g,-1,HIP,ph+Math.PI,mv,legc,boot,true);
  // viitta / nuolikotelo selässä
  const cw=Math.sin(t*5)*(mv?1.5:.6);
  if(k=='sword'&&!ban)curve(g,[[-4,HIP-26],[-12,HIP-18,-14+cw,HIP-2],[-10,HIP+2,-5,HIP-1]],TD,2.5);
  if(k=='archer'||k=='barcher'){path(g,[-9,HIP-25,-4,HIP-27,-2,HIP-10,-7,HIP-8],'#6a4420',2);for(let i=0;i<3;i++){ln(g,-7+i*1.6,HIP-26-i*.5,-8.5+i*1.6,HIP-31,'#e9e4d6',1.3);path(g,[-9.5+i*1.6,HIP-31,-7.5+i*1.6,HIP-31,-8.5+i*1.6,HIP-34],ban?'#5a1a14':TC,0)}}
  // taempi käsi (miekkamies: miekka, kyläläinen: -)
  if(k=='sword'){const a=-2.3+sw*1.9,ex=-1+Math.cos(a)*9,ey=HIP-23+Math.sin(a)*9;
    seg(g,-1,HIP-23,ex,ey,STEEL_D,3.6);g.save();g.translate(ex,ey);g.rotate(a+.35);
    path(g,[2,-1.6,22,-1.3,25,0,22,1.3,2,1.6],'#e3e9ee',2);ln(g,3,0,21,0,'#9aa5b0',.8);path(g,[0,-4.5,2,-4.5,2,4.5,0,4.5],GOLD,1.5);seg(g,-4,0,0,0,'#5a3418',2.2);g.restore();dot(g,ex,ey,2.3,STEEL_D,1.5)}
  if(k=='bandit'){const a=-2.2+sw*1.9,ex=-1+Math.cos(a)*9,ey=HIP-23+Math.sin(a)*9;
    seg(g,-1,HIP-23,ex,ey,'#5a1a14',3.6);g.save();g.translate(ex,ey);g.rotate(a+.3);seg(g,0,0,15,0,'#5a3418',2.6);dot(g,16,0,3.6,'#3a2010',2);for(let i=0;i<3;i++)dot(g,14+i*1.8,-3,.7,'#ccc');g.restore();dot(g,ex,ey,2.3,skin,1.5)}
  // vartalo
  const body=k=='sword'?STEEL:ban?'#6a2a1e':k=='vil'?TC:'#4f6b3a';
  curve(g,[[-6,HIP-27],[6,HIP-28],[8,HIP-17,6,HIP+1],[-6,HIP+1],[-8,HIP-15,-6,HIP-27]],body);
  if(k=='sword'&&!ban){curve(g,[[-5,HIP-20],[5,HIP-21],[7,HIP-11,6,HIP+2],[-6,HIP+2],[-7,HIP-10,-5,HIP-20]],TC,2)}
  if(k=='archer'){curve(g,[[-5,HIP-22],[5,HIP-23],[7,HIP-12,6,HIP+2],[-6,HIP+2],[-7,HIP-11,-5,HIP-22]],TC,2);ln(g,-5,HIP-24,5,HIP-6,'#6a4420',2)}
  if(k=='vil'){curve(g,[[-4,HIP-14],[5,HIP-14],[6,HIP-6,5,HIP+2],[-5,HIP+2],[-5,HIP-6,-4,HIP-14]],'#efe6cf',2)}
  if(ban){path(g,[-5,HIP-12,-1,HIP-12,-1,HIP-8,-5,HIP-8],'#8a5a3a',1.2);ln(g,-6,HIP-24,6,HIP-4,'#3a2a20',2)}
  ln(g,-6,HIP-3,6,HIP-3.5,'#5a3a1a',2.5);if(!ban&&k!='vil')dot(g,0,HIP-3.3,1.2,GOLD);
  // lähempi jalka
  walkLeg(g,1,HIP,ph,mv,legc,boot,false);
  if(k=='sword'){const s=mv?Math.sin(ph):0;dot(g,1+s*5+1.5,HIP+9-(mv?Math.max(0,-Math.cos(ph))*3:0),2.4,'#d3dbe2',1.5)}
  const drawHead=()=>{
  // pää
  const hx=1,hy=HIP-34;
  dot(g,hx,hy,5.5,skin,2.5);dot(g,hx+3,hy-.5,.9,INK);
  if(k=='sword'){curve(g,[[hx-6.5,hy+1],[hx-6.5,hy-9,hx,hy-9],[hx+6.5,hy-9,hx+6.5,hy-1],[hx+3,hy-1],[hx+3,hy+5],[hx+1.5,hy+5],[hx+1.5,hy-1],[hx-6.5,hy+1]],STEEL,2.5);
    ln(g,hx-5,hy-6,hx-1,hy-8,'#eef3f7',1.5);curve(g,[[hx,hy-9],[hx-4,hy-16,hx-12+cw,hy-13],[hx-8,hy-12,hx-6+cw,hy-9],[hx-3,hy-11,hx,hy-9]],TC,2);
    path(g,[hx+3.2,hy+1.5,hx+6,hy+1.5,hx+5,hy+5,hx+3.2,hy+4.5],'#5a3a1a',0)}
  else if(k=='archer'){curve(g,[[hx-7,hy+3],[hx-8,hy-9,hx,hy-9.5],[hx+7,hy-9,hx+6.5,hy-2],[hx+3,hy-4,hx-1,hy-1],[hx-3,hy+2,hx-7,hy+3]],'#3d5a2a',2.5);path(g,[hx-6,hy-6,hx-13+cw,hy-2,hx-7,hy-1],'#3d5a2a',2);path(g,[hx+1,hy-8,hx-3,hy-15,hx-1,hy-8.5],'#c33',1.5)}
  else if(k=='vil'){curve(g,[[hx-11,hy-3],[hx,hy-6,hx+11,hy-3],[hx+6,hy-1,hx,hy-2],[hx-6,hy-1,hx-11,hy-3]],'#e6c36a',2);curve(g,[[hx-5,hy-4],[hx-5,hy-11,hx,hy-11],[hx+5,hy-11,hx+5,hy-4]],'#e6c36a',2);ln(g,hx-5,hy-5,hx+5,hy-5,'#b5452a',1.6);path(g,[hx+2,hy+2,hx+5.5,hy+1.5,hx+4,hy+5],'#7a4a20',0)}
  else{curve(g,[[hx-7,hy+3],[hx-8,hy-9,hx,hy-9.5],[hx+7,hy-9,hx+6.8,hy+1],[hx+3,hy-1.5,hx-1,hy-1],[hx-3,hy+2,hx-7,hy+3]],'#2a1814',2.5);path(g,[hx-.5,hy-.5,hx+6.3,hy-.5,hx+6,hy+4,hx-.5,hy+4],'#1a0d0a',0);dot(g,hx+3.5,hy-2.2,.9,'#fff');path(g,[hx-6,hy-5,hx-13+cw,hy+2,hx-6,hy],'#2a1814',2)}
  };
  const drawHand=()=>{
  // lähempi käsi
  if(k=='sword'){const sx=-1,sy=HIP-16;seg(g,1,HIP-23,4,HIP-14,STEEL_D,3.6);
    curve(g,[[sx-4,sy-8],[sx+6,sy-8],[sx+6,sy+2],[sx+6,sy+8,sx+1,sy+11],[sx-4,sy+8,sx-4,sy+2]],TC,2.5);g.lineWidth=1.5;g.strokeStyle='#e3e9ee';g.stroke();
    path(g,[sx,sy-6.5,sx+2,sy-6.5,sx+2,sy+8,sx,sy+8],GOLD,0);path(g,[sx-2.8,sy-1.5,sx+4.8,sy-1.5,sx+4.8,sy+.5,sx-2.8,sy+.5],GOLD,0)}
  else if(k=='archer'||k=='barcher'){const dr=atk?Math.max(0,Math.sin(t*4))*5:0,bx=9,by=HIP-20;
    g.lineWidth=4.2;g.strokeStyle=INK;g.beginPath();g.arc(bx-6,by,13,-1.05,1.05);g.stroke();g.lineWidth=2.4;g.strokeStyle='#8a5424';g.stroke();
    const tx=bx-6+13*Math.cos(1.05),ty=13*Math.sin(1.05);ln(g,tx,by-ty,bx-2-dr,by,'#eee',.8);ln(g,bx-2-dr,by,tx,by+ty,'#eee',.8);
    seg(g,1,HIP-23,bx+6.5,by,ban?'#6a2a1e':'#4f6b3a',3.4);dot(g,bx+7,by,2.2,skin,1.5);
    seg(g,1,HIP-21,bx-3-dr,by,ban?'#6a2a1e':'#4f6b3a',3.2);dot(g,bx-2.5-dr,by,2,skin,1.5);
    if(atk||!mv){ln(g,bx-4-dr,by,bx+12,by,'#c8b28a',1.3);path(g,[bx+12,by-1.8,bx+15,by,bx+12,by+1.8],'#9aa5b0',0)}}
  else if(k=='vil'){
    const tool=o.tool||'axe', S7=Math.sin(t*7), up=Math.max(0,S7);
    const handAt=(a,r,draw)=>{ // r: 0 = käsi alhaalla, 1 = työkalu nostettu (käsi nousee pään yläpuolelle, terä pään taakse)
      const hx=5.5-r*2.5,hy=HIP-14.5-r*13;
      seg(g,1,HIP-23,hx,hy,TC,3.6);g.save();g.translate(hx,hy);g.rotate(a);draw();g.restore();dot(g,hx,hy,2.2,skin,1.5)};
    const wood='#a0703a';
    if(tool==='axe'){ // puu: kirves, terä lyöntisuuntaan
      handAt(atk?-2.6+up*2.4:1.75,atk?1-up:0,()=>{seg(g,-4,0,19,0,wood,1.5);
        curve(g,[[15,1.2],[16,4,15,7],[19,9.5,23,8.5],[21.5,3,23,-1.5],[19,-1,16,-1.5],[15,-1.2]],'#c9d1d8',1.6);
        ln(g,22.4,7.8,21.8,-.8,'#f4f7fa',1.2);path(g,[14,-1.6,17,-1.6,17,1.6,14,1.6],'#5a5048',1)});
    }else if(tool==='pick'){ // kulta: hakku, kaksi kärkeä
      handAt(atk?-2.5+up*2.5:1.75,atk?1-up:0,()=>{seg(g,-4,0,18,0,wood,1.5);
        curve(g,[[17,-10],[21,-4,20.5,0],[21,4,17,10],[18.5,4,18,0],[18.5,-4,17,-10]],'#9aa5b0',1.6);
        ln(g,18,-9,19.6,-1,'#e3e9ee',.9);path(g,[16.5,-1.6,19.5,-1.6,19.5,1.6,16.5,1.6],'#5a5048',1)});
    }else if(tool==='hoe'){ // pelto: kuokka maata vasten
      handAt(atk?-1.9+up*2.2:1.75,atk?(1-up)*.6:0,()=>{seg(g,-6,0,22,0,wood,1.5);path(g,[20,0,24,0,25,8,21,8],'#9aa5b0',1.6);ln(g,24.2,1,24.8,7.4,'#e3e9ee',.8)});
    }else if(tool==='hammer'){ // rakentaminen ja korjaus: vasara
      handAt(atk?-2.2+up*1.7:1.75,atk?(1-up):0,()=>{seg(g,-2,0,10,0,wood,1.6);path(g,[9,-4.5,14,-4.5,14,4.5,9,4.5],'#7d8790',1.6);ln(g,13.3,-3.6,13.3,3.6,'#c9d1d8',.9)});
    }else if(tool==='basket'){ // marjat: kori lanteella, käsi poimii
      curve(g,[[-3,HIP-7],[10,HIP-7],[9,HIP+2,7,HIP+3],[0,HIP+3],[-2,HIP+2,-3,HIP-7]],'#c08a4a',1.8);
      for(let i=0;i<4;i++)dot(g,-.5+i*2.6,HIP-7.5-(i%2),1.6,'#6a2c8a',.8);
      ln(g,-1,HIP-3,9,HIP-3,'#8a5a2a',1);g.beginPath();g.arc(3.5,HIP-7,5.5,Math.PI,0);g.lineWidth=1.4;g.strokeStyle='#8a5a2a';g.stroke();
      const hx=11+(atk?S7*1.5:0),hy=HIP-17+(atk?up*6:3);
      seg(g,1,HIP-23,hx,hy,TC,3.4);dot(g,hx,hy,2.2,skin,1.5);dot(g,hx+1.5,hy-1.5,1.4,'#6a2c8a',.8);
    }else if(tool==='rod'){ // kala: onki veteen, koho keinuu
      const bob=Math.sin(t*7)*1.2,hx=9,hy=HIP-16;
      seg(g,1,HIP-23,hx,hy,TC,3.4);
      const tx=38,ty=HIP-42+bob*.4;
      seg(g,hx-3,hy+3,tx,ty,'#8a5a2a',1);
      g.lineWidth=.7;g.strokeStyle='#eee';g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(tx+5,ty+18,tx+4,-6+bob);g.stroke();
      dot(g,tx+4,-6+bob,1.8,'#e23b2a',.8);path(g,[tx+2.4,-6+bob,tx+5.6,-6+bob,tx+4,-4+bob],'#fff',0);
      dot(g,hx,hy,2.2,skin,1.5);
    }
  }
  else{seg(g,1,HIP-23,6,HIP-14,'#6a2a1e',3.6);dot(g,6.5,HIP-13.5,2.2,skin,1.5)}
  };
  // kyläläisen työkalu kulkee pään takaa, muilla käsi on pään edessä
  if(k==='vil'){drawHand();drawHead();}else{drawHead();drawHand();}
  g.restore();
}

  const FOOT = { s: 0.5, b: [-24, -80, 36, 8] }, VIL = { s: 0.5, b: [-24, -80, 50, 8] }, HORSE = { s: 0.4, b: [-54, -140, 58, 16] };
  const RES = 3, NF = 8, cache = new Map();
  let budget = 0;
  function render(type, col, dark, ban, state, fr, tool) {
    const horse = type === 'knight' || type === 'brider', B = horse ? HORSE : type === 'vil' ? VIL : FOOT;
    const [x0, y0, x1, y1] = B.b, k = B.s * RES;
    const c = document.createElement('canvas');
    c.width = Math.ceil((x1 - x0) * k); c.height = Math.ceil((y1 - y0) * k);
    const g = c.getContext('2d'); g.scale(k, k); g.translate(-x0, -y0);
    const mv = state === 1, atk = state === 2;
    const per = atk ? 2 * Math.PI / 7 : 2 * Math.PI / 9, t = (fr / NF) * per + (atk ? per * 0.05 : 0);
    const kk = type === 'barcher' ? 'barcher' : type === 'bandit' ? 'bandit' : type === 'archer' ? 'archer' : type === 'sword' ? 'sword' : 'vil';
    if (horse) knight(g, t, { ban, col, dark, mv, atk });
    else foot(g, t, { k: kk, ban, col, dark, mv, atk: atk || (tool === 'rod'), tool });
    return { c, ox: x0 * B.s, oy: y0 * B.s, w: (x1 - x0) * B.s, h: (y1 - y0) * B.s };
  }
  function get(type, o, col, dark, ban, state, fr, tool) {
    if (state === 0) fr = 0;
    const key = type + '|' + o + '|' + state + '|' + fr + '|' + (tool || '');
    let sp = cache.get(key);
    if (sp) return sp;
    if (budget <= 0) { // liian monta uutta kuvaa tässä ruudussa: käytä seisova asento, jos se on jo valmiina
      const idle = cache.get(type + '|' + o + '|0|0|');
      if (idle) return idle;
    }
    budget--;
    sp = render(type, col, dark, ban, state, fr, tool); cache.set(key, sp);
    return sp;
  }
  return { get, frame() { budget = 14; }, NF };
})();
