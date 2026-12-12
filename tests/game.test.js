'use strict';
/* Test logic game, chạy thẳng mã trong index.html qua DOM giả.
   Chạy: node tests/game.test.js

   Harness tự dựng lại từ index.html mỗi lần chạy, nên không bao giờ test
   nhầm một bản sao cũ. Thời gian do test bơm vào từng khung một, nên kết quả
   lặp lại được — không phụ thuộc máy nhanh hay chậm. */
const fs=require('fs'),assert=require('assert'),path=require('path');
const mkdom=require('./dom-stub.js');
const HARNESS=require('./build-harness.js');
let t=0;
const env=mkdom(844,390,2);
global.performance={now:()=>t};
eval(fs.readFileSync(HARNESS,'utf8'));
const A=global.__api;
function step(n){for(let i=0;i<n;i++){const f=env.frames.pop();env.frames.length=0;t+=16.6;f(t);}}
let pass=0,fail=0;
function T(name,fn){try{fn();pass++;console.log('  ok   '+name);}
  catch(e){fail++;console.log('  FAIL '+name+'\n       '+e.message);}}

console.log('\nCướp Biển Giữ Táo — logic game\n');

/* đặt một con mòng ngay sát giỏ táo để nó cướp được trong vài frame */
function atBasket(G){
  const V=A.V(), y=V.WATER-70;
  G.gulls.push({kind:'gull',x:V.shipX,y:y,y0:y,dir:-1,py:y,vyv:0,tilt:0,yGlide:y,
    sp:60,ph:0,wph:0,amp:0,hp:1,dive:true,flee:false,apple:false,tx:0,r:17});
}
/* bắn trúng một con thuộc loại cho trước */
function ban(G,kind,r){
  const V=A.V(), y=V.HORIZON-90;
  G.gulls.length=0;G.balls.length=0;
  G.gulls.push({kind:kind,x:V.Wu*0.6,y:y,y0:y,dir:-1,py:y,vyv:0,tilt:0,yGlide:y,
    sp:0,ph:0,wph:0,amp:0,hp:1,dive:false,flee:false,apple:false,tx:0,r:r||17});
  G.balls.push({x:V.Wu*0.6,y:y,vx:0,vy:0,r:7,sp:0});
  step(2);
}
console.log('\nCướp Biển Giữ Táo — game logic\n');
A.startGame();step(3);

T('bắt đầu: 3 táo, vòng 1, 0 điểm',()=>{
  const G=A.G();
  assert.strictEqual(G.apples,3);assert.strictEqual(G.legs,0);assert.strictEqual(G.score,0);
  assert.strictEqual(A.vong(),1);assert.strictEqual(A.ST(),'play');
});

T('bốn đảo lặp lại mãi, vòng không có giới hạn',()=>{
  const want=['ĐẢO THIÊN ĐƯỜNG','VÙNG ĐẤT CÂM LẶNG','VÙNG NÓI DỐI','ĐẢO KHO BÁU'];
  assert.deepStrictEqual(A.ISLANDS().map(i=>i.ten),want);
  const G=A.G();
  for(let i=0;i<12;i++){
    G.legs=i;
    assert.strictEqual(A.isl().ten,want[i%4],'vòng '+(i+1));
    assert.strictEqual(A.vong(),i+1,'số vòng không bị chặn');
  }
  G.legs=3; assert.ok(A.khoBau(),'vòng 4 là Kho Báu');
  G.legs=7; assert.ok(A.khoBau(),'vòng 8 cũng là Kho Báu');
  G.legs=0;
});

T('mỗi vòng đúng 60 giây',()=>{
  const G=A.G();
  A.setState('play');G.legs=0;G.leg=0;G.apples=999;   /* khỏi bị cướp hết táo giữa chừng */
  const n=Math.round(60/0.0166);
  step(n-6);
  assert.strictEqual(A.G().legs,0,'trước 60 giây vẫn đang vòng 1');
  step(12);
  assert.strictEqual(A.G().legs,1,'qua 60 giây là sang vòng 2');
});

T('qua một vòng: +1 táo, +150×số vòng điểm, hiện tên đảo',()=>{
  const G=A.G();A.setState('play');
  G.legs=0;G.apples=3;G.score=1000;G.leg=0.9999;G.gulls.length=0;
  step(2);
  const H=A.G();
  assert.strictEqual(H.legs,1);
  assert.strictEqual(H.apples,4,'3+1 táo');
  assert.strictEqual(H.score,1150,'1000 + 150×1');
  assert.ok(/ĐẢO THIÊN ĐƯỜNG/.test(H.banner),'banner: '+H.banner);
});

T('táo không vượt trần 8',()=>{
  const G=A.G();G.apples=8;G.leg=0.9999;step(2);
  assert.strictEqual(A.G().apples,8);
});

T('độ khó lên một bậc mỗi 20 giây chơi, trong bậc thì đứng yên',()=>{
  const G=A.G();
  G.tp=0;  assert.strictEqual(A.bac(),0);
  const d0=A.V().Dif;
  G.tp=19.9;assert.strictEqual(A.bac(),0,'chưa tới 20 giây vẫn bậc 0');
  assert.strictEqual(A.V().Dif,d0,'trong cùng một bậc, độ khó không đổi');
  G.tp=20;  assert.strictEqual(A.bac(),1,'đúng 20 giây là lên bậc 1');
  assert.ok(A.V().Dif>d0,'lên bậc thì khó hơn');
  G.tp=240; assert.strictEqual(A.bac(),12,'trọn 4 phút là 12 bậc');
});

T('lên bậc thì mòng sinh mau hơn và bay nhanh hơn',()=>{
  const G=A.G();
  function do_(tp){
    G.tp=tp;G.leg=0;G.gulls.length=0;
    for(let i=0;i<300;i++)A.spawnGull();
    const plain=G.gulls.filter(g=>g.kind==='gull');
    const D=A.V().Dif;
    return {nhip:Math.max(.55,1.75-.17*D), toc:plain.reduce((a,g)=>a+g.sp,0)/plain.length};
  }
  const dau=do_(0), cuoi=do_(220);
  assert.ok(cuoi.nhip<dau.nhip*0.78,'nhịp sinh ngắn hẳn: '+dau.nhip.toFixed(2)+' -> '+cuoi.nhip.toFixed(2));
  assert.ok(cuoi.toc>dau.toc*1.5,'bay nhanh hơn rõ: '+dau.toc.toFixed(0)+' -> '+cuoi.toc.toFixed(0));
  G.tp=0;
});

T('mòng cướp chỉ xuất hiện khi đã chơi được một lúc',()=>{
  const G=A.G();
  function raider(tp){
    G.tp=tp;G.gulls.length=0;
    for(let i=0;i<400;i++)A.spawnGull();
    return G.gulls.filter(g=>g.kind==='raider');
  }
  assert.strictEqual(raider(0).length,0,'đầu game chưa có mòng cướp');
  const r=raider(180);
  assert.ok(r.length>20,'về sau phải có mòng cướp, có '+r.length);
  assert.ok(r.every(g=>g.dive),'mòng cướp lao xuống ngay');
  G.tp=0;
});

T('phút đầu KHÔNG có chim đen, sau đó mới xuất hiện và dày dần',()=>{
  const G=A.G();
  function den(tp,legs){
    G.tp=tp;G.legs=legs===undefined?Math.min(3,Math.floor(tp/60)):legs;
    G.gulls.length=0;
    for(let i=0;i<3000;i++)A.spawnGull();
    const d=G.gulls.filter(g=>g.kind==='den');
    assert.ok(d.every(g=>!g.dive),'chim đen không bổ nhào');
    assert.ok(d.every(g=>g.yGlide===g.y0),'chim đen bay thẳng ngang');
    return d.length/3000;
  }
  assert.strictEqual(den(0,0),0,'giây 0 không có chim đen');
  assert.strictEqual(den(59.9,0),0,'giây 59,9 vẫn chưa có chim đen');
  const p60=den(60,1), p110=den(110,1), p200=den(200,3);
  assert.ok(p60>0,'qua phút đầu là bắt đầu có: '+(p60*100).toFixed(1)+'%');
  assert.ok(p110>=p60,'càng về sau càng dày');
  assert.ok(p200>p110*1.3,'vào bão thì dày hơn hẳn: '+(p200*100).toFixed(1)+'%');
  assert.ok(p200<0.30,'không được lấn át hết các loài khác');
  G.tp=0;G.legs=0;G.gulls.length=0;
});

/* ---- chim trắng mang bom ---- */

T('chim bom: phút đầu chưa có, sau đó mới xuất hiện',()=>{
  const G=A.G();
  function bom(tp){
    G.tp=tp;G.legs=Math.min(3,Math.floor(tp/60));G.gulls.length=0;
    for(let i=0;i<3000;i++)A.spawnGull();
    return G.gulls.filter(g=>g.kind==='bom');
  }
  assert.strictEqual(bom(0).length,0,'giây 0 chưa có');
  assert.strictEqual(bom(59.9).length,0,'giây 59,9 vẫn chưa có');
  const b=bom(120);
  assert.ok(b.length>80,'từ phút thứ hai phải có, có '+b.length);
  assert.ok(b.every(g=>!g.dive),'chim bom không bổ nhào');
  assert.ok(b.every(g=>g.yGlide===g.y0),'bay thẳng ngang');
  assert.ok(b.every(g=>g.tha===false),'lúc sinh ra vẫn đang ôm bom');
  G.tp=0;G.legs=0;G.gulls.length=0;
});

T('chim bom bay tới trên tàu thì nhả bom',()=>{
  const G=A.G();const V=A.V();
  A.setState('play');G.apples=5;G.gulls.length=0;G.booms.length=0;G.balls.length=0;
  const y=V.HORIZON-80;
  G.gulls.push({kind:'bom',x:V.shipX+120,y:y,y0:y,dir:-1,py:y,vyv:0,tilt:0,yGlide:y,
    sp:300,ph:0,wph:0,amp:0,hp:1,dive:false,flee:false,apple:false,
    tha:false,txBom:V.shipX+40,tx:0,r:18});
  step(2);
  assert.strictEqual(A.G().booms.length,0,'chưa tới chỗ thì chưa thả');
  step(20);
  assert.strictEqual(A.G().booms.length,1,'qua điểm thả là nhả bom');
  assert.strictEqual(A.G().gulls[0].tha,true,'đánh dấu đã thả, không thả hai lần');
  step(30);
  assert.ok(A.G().booms.length<=1,'mỗi con chỉ thả đúng một quả');
});

T('bom rơi trúng tàu: -300 điểm và mất 1 quả táo',()=>{
  const G=A.G();const V=A.V();
  A.setState('play');G.score=5000;G.apples=5;G.combo=4;
  G.gulls.length=0;G.balls.length=0;G.booms.length=0;
  G.booms.push({x:V.shipX,y:V.WATER-120,vy:200,sp:0,quay:0});
  step(40);
  assert.strictEqual(A.G().booms.length,0,'bom đã nổ');
  assert.strictEqual(A.G().score,4700,'5000 - 300');
  assert.strictEqual(A.G().apples,4,'mất đúng 1 quả');
  assert.strictEqual(A.G().combo,0,'mất combo');
});

T('bom rơi ra ngoài tàu thì chỉ tõm xuống biển, không mất gì',()=>{
  const G=A.G();const V=A.V();
  A.setState('play');G.score=5000;G.apples=5;
  G.gulls.length=0;G.balls.length=0;G.booms.length=0;
  G.booms.push({x:V.Wu-40,y:V.WATER-120,vy:200,sp:0,quay:0});  /* xa tàu */
  step(40);
  assert.strictEqual(A.G().booms.length,0);
  assert.strictEqual(A.G().score,5000,'không trừ điểm');
  assert.strictEqual(A.G().apples,5,'không mất táo');
});

T('hạ chim bom trước khi nó thả: +30 điểm, quả bom tắt theo',()=>{
  const G=A.G();const V=A.V();
  A.setState('play');G.score=1000;G.combo=0;G.apples=5;
  G.gulls.length=0;G.balls.length=0;G.booms.length=0;
  const y=V.HORIZON-90;
  G.gulls.push({kind:'bom',x:V.Wu*0.6,y:y,y0:y,dir:-1,py:y,vyv:0,tilt:0,yGlide:y,
    sp:0,ph:0,wph:0,amp:0,hp:1,dive:false,flee:false,apple:false,
    tha:false,txBom:-9999,tx:0,r:18});
  G.balls.push({x:V.Wu*0.6,y:y,vx:0,vy:0,r:7,sp:0});
  step(2);
  assert.strictEqual(A.G().score,1030,'1000 + 30');
  assert.strictEqual(A.G().gulls.length,0,'chim biến mất');
  assert.strictEqual(A.G().booms.length,0,'không có quả bom nào rơi ra');
  assert.strictEqual(A.G().apples,5);
});

T('bắn trúng quả bom đang rơi thì gỡ được, có thưởng',()=>{
  const G=A.G();const V=A.V();
  A.setState('play');G.score=1000;G.combo=0;G.apples=5;
  G.gulls.length=0;G.balls.length=0;G.booms.length=0;
  const by=V.WATER-200;
  G.booms.push({x:V.shipX,y:by,vy:0,sp:0,quay:0});
  G.balls.push({x:V.shipX,y:by,vx:0,vy:0,r:7,sp:0});
  step(2);
  assert.strictEqual(A.G().booms.length,0,'bom đã bị gỡ');
  assert.strictEqual(A.G().score,1050,'1000 + 50 (combo ×1)');
  assert.strictEqual(A.G().apples,5,'không mất táo');
  assert.strictEqual(A.G().balls.length,0,'viên đạn đã dùng');
});

T('bom nổ làm hết táo thì kết thúc lượt',()=>{
  const G=A.G();const V=A.V();
  A.setMe({ten:'Người Test',sdt:'0912345678',token:null});
  A.setState('play');G.score=4400;G.apples=1;G.legs=2;
  G.gulls.length=0;G.balls.length=0;G.booms.length=0;
  G.booms.push({x:V.shipX,y:V.WATER-120,vy:200,sp:0,quay:0});
  step(40);
  assert.strictEqual(A.ST(),'over');
  const saved=JSON.parse(env.store['cbgt.scores']||'[]');
  const last=saved[saved.length-1];
  assert.strictEqual(last.ketThuc,'het_tao');
  assert.strictEqual(last.diem,4100,'4400 - 300 rồi mới kết thúc');
});

T('bão từ vòng 3; vòng Kho Báu là quãng nghỉ, cứ bốn vòng một lần',()=>{
  const G=A.G();
  A.setState('play');G.apples=99;
  G.legs=0;G.night=0;G.clear=0;step(30);
  assert.ok(A.G().night<0.02,'vòng 1 sáng');
  assert.strictEqual(A.wind(),0,'vòng 1 không gió');
  G.legs=1;step(30);
  assert.ok(A.G().night<0.02,'vòng 2 sáng');
  G.legs=2;step(220);
  assert.ok(A.G().night>0.6,'vòng 3 tối, night='+A.G().night.toFixed(2));
  assert.ok(Math.abs(A.wind())>0,'vòng 3 có gió');
  G.legs=3;step(320);
  assert.ok(A.G().clear>0.95,'vòng 4 Kho Báu trời quang, clear='+A.G().clear.toFixed(2));
  assert.ok(A.V().gloom<0.02,'hết bão, gloom='+A.V().gloom.toFixed(3));
  G.legs=4;step(320);
  assert.ok(A.G().night>0.6,'vòng 5 bão quay lại, night='+A.G().night.toFixed(2));
  assert.ok(A.G().clear<0.05,'hết quãng nghỉ');
  G.legs=0;G.night=0;G.clear=0;G.apples=3;
});

T('bắn trúng chim đen: -100 điểm, mất combo',()=>{
  const G=A.G();
  A.setState('play');G.legs=2;G.leg=.2;G.score=1000;G.combo=4;G.apples=5;
  ban(G,'den',18);
  assert.strictEqual(A.G().score,900,'1000 - 100');
  assert.strictEqual(A.G().combo,0,'combo về 0');
  assert.strictEqual(A.G().apples,5,'không mất táo');
  assert.strictEqual(A.G().gulls.length,0,'chim trúng đạn biến mất ngay');
});

/* ---- mòng vàng: bay lắt léo, 5 giây không hạ được là nó cướp táo ---- */

function thaVang(G,V,x,y){
  G.gulls.length=0;
  G.gulls.push({kind:'golden',x:x,y:y,y0:y,dir:-1,py:y,vyv:0,tilt:0,yGlide:y,
    sp:120,ph:1.2,wph:0,amp:18,hp:1,dive:false,flee:false,apple:false,
    tha:false,tuoi:0,doi:0,hx:0,hy:0,tx:0,r:15});
  return G.gulls[0];
}

/* Thả một con mòng vàng rồi theo dõi nó bay, trả về số liệu về đường bay.
   Dọn sạch khi xong: hàm này chạy hàng nghìn khung, nếu để lại mòng hoang,
   đạn hoang hay hạt thì test chạy sau bị chúng phá (đã từng đỏ vì thế). */
function veto(G,V){
  thaVang(G,V,V.Wu-60,V.HORIZON-110);
  let truoc=null,doiChieu=0,doc=0,duong=0;
  const dau={x:V.Wu-60,y:V.HORIZON-110};
  let cuoi=dau;
  for(let i=0;i<240;i++){
    G.spawn=99;                       /* đừng sinh thêm mòng trong lúc đo */
    step(1);
    const g=A.G().gulls.find(x=>x.kind==='golden'); if(!g)break;
    cuoi={x:g.x,y:g.y};
    if(truoc){
      const dx=g.x-truoc.x, dy=g.y-truoc.y;
      duong+=Math.sqrt(dx*dx+dy*dy);
      if(truoc.dx!==0&&Math.sign(dx)!==Math.sign(truoc.dx))doiChieu++;
      doc+=Math.abs(dy);
      truoc={x:g.x,y:g.y,dx:dx};
    } else truoc={x:g.x,y:g.y,dx:0};
  }
  const thang=Math.hypot(cuoi.x-dau.x,cuoi.y-dau.y)||1;
  G.gulls.length=0;G.balls.length=0;G.booms.length=0;G.parts.length=0;
  G.combo=0;G.spawn=1.1;
  return {doiChieu:doiChieu,doc:doc,quanhCo:duong/thang};
}

T('mòng vàng không bay theo tuyến cố định',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.apples=9999;G.tp=60;G.legs=1;
  const r=veto(G,V);
  /* Hai thứ con mòng vàng LUÔN làm: lượn dọc rất nhiều, và đi đường vòng vèo
     dài hơn hẳn đường thẳng nối hai đầu. Bay theo tuyến thì tỉ số này ≈ 1. */
  /* Ngưỡng lấy từ đo 200 lần thả: lượn dọc thấp nhất 182 đơn vị, đường bay
     ngắn nhất vẫn gấp 1,17 lần đường thẳng. Để chừa biên an toàn. */
  assert.ok(r.doc>140,'phải lên xuống nhiều, tổng '+r.doc.toFixed(0)+' đơn vị');
  assert.ok(r.quanhCo>1.1,'đường bay phải vòng vèo, gấp '+r.quanhCo.toFixed(2)+' lần đường thẳng');
  G.apples=3;
});

T('phần lớn mòng vàng có lùi lại giữa đường ít nhất một lần',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.apples=9999;G.tp=60;G.legs=1;
  /* Lùi lại là chuyện NGẪU NHIÊN (hx bốc được số dương, ~19% mỗi nhịp), nên
     kiểm trên một con là test lúc xanh lúc đỏ. Kiểm trên 12 con: mỗi con sống
     ~5 giây, bốc chừng 9 nhịp. Đo 200 lần thả: 181 con có lùi (90,5%), nên
     trung bình 11/12 con. Ngưỡng 6/12 bỏ xa chỗ đó, nhưng vẫn bắt được ngay
     nếu luật lùi bị gỡ mất. */
  let co=0;
  for(let i=0;i<12;i++) if(veto(G,V).doiChieu>0) co++;
  assert.ok(co>=6,'chỉ '+co+'/12 con lùi lại — luật lùi hỏng rồi');
  G.apples=3;
});

T('mòng vàng luôn ở trong vùng bay, không chui xuống biển hay lên quá cao',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.apples=9999;G.tp=60;G.legs=1;
  thaVang(G,V,V.Wu-60,V.HORIZON-110);
  let min=1e9,max=-1e9;
  for(let i=0;i<240;i++){
    step(1);
    const g=A.G().gulls.find(x=>x.kind==='golden'); if(!g||g.dive)break;
    min=Math.min(min,g.y);max=Math.max(max,g.y);
  }
  assert.ok(min>=V.BAND_TOP-1,'không vượt lên trên vùng bay, thấp nhất '+min.toFixed(0));
  assert.ok(max<=V.BAND_BOT+1,'không chui xuống dưới vùng bay, cao nhất '+max.toFixed(0));
  G.apples=3;
});

T('quá 5 giây không bị hạ thì mòng vàng tự bổ nhào',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.apples=9999;G.tp=60;G.legs=1;
  thaVang(G,V,V.Wu-60,V.HORIZON-110);
  step(Math.round(4.5/0.0166));
  let g=A.G().gulls.find(x=>x.kind==='golden');
  assert.ok(g&&!g.dive,'4,5 giây thì vẫn đang lượn');
  step(Math.round(0.8/0.0166));
  g=A.G().gulls.find(x=>x.kind==='golden');
  assert.ok(g&&g.dive,'quá 5 giây là phải bổ nhào');
  G.apples=3;
});

T('mòng vàng bổ nhào xong cướp được 1 quả táo',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.apples=5;G.tp=60;G.legs=1;G.balls.length=0;
  const y=V.WATER-70;
  thaVang(G,V,V.shipX,y);
  G.gulls[0].dive=true;G.gulls[0].sp=60;
  step(4);
  assert.strictEqual(A.G().apples,4,'mất đúng 1 quả');
  assert.ok(A.G().gulls[0]&&A.G().gulls[0].apple,'bay đi với quả táo');
  G.apples=3;
});

T('hạ mòng vàng trước 5 giây: +100 điểm và không mất táo',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.apples=5;G.score=1000;G.combo=0;G.tp=60;G.legs=1;
  const y=V.HORIZON-90;
  const g=thaVang(G,V,V.Wu*0.6,y);
  G.balls.length=0;
  G.balls.push({x:g.x,y:g.y,vx:0,vy:0,r:7,sp:0});
  step(2);
  assert.strictEqual(A.G().score,1100,'1000 + 100');
  assert.strictEqual(A.G().apples,5,'không mất táo');
  assert.strictEqual(A.G().gulls.length,0);
  G.apples=3;
});

T('mòng vàng trôi khỏi mép trái thì tự dọn, không dồn lại',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.apples=9999;G.tp=60;G.legs=1;
  const g=thaVang(G,V,-130,V.HORIZON-100);
  step(3);
  assert.strictEqual(A.G().gulls.filter(x=>x.kind==='golden').length,0,'phải bị xoá');
  G.apples=3;
});

T('không con chim nào nhả táo — táo chỉ đến từ việc qua vòng',()=>{
  const G=A.G();
  G.legs=2;G.leg=.2;G.apples=4;G.score=0;
  ['golden','gull','fat','raider'].forEach(k=>{
    G.combo=0;ban(G,k);
    assert.strictEqual(A.G().apples,4,'bắn '+k+' không được thêm táo');
  });
});

T('combo nhân tối đa ×5',()=>{
  const G=A.G(),V=A.V();
  A.setState('play');G.legs=2;G.tp=60;G.score=0;G.combo=9;G.apples=8;
  const g=thaVang(G,V,V.Wu*0.6,V.HORIZON-90);
  G.balls.length=0;
  G.balls.push({x:g.x,y:g.y,vx:0,vy:0,r:7,sp:0});
  step(2);
  assert.strictEqual(A.G().score,500,'100 × 5, không hơn');
});

T('điểm không bị âm khi bắn nhầm liên tục',()=>{
  const G=A.G();
  G.legs=2;G.score=10;
  ban(G,'den',18);
  assert.strictEqual(A.G().score,0,'chạm đáy ở 0, không âm');
});

T('chim đen bay hết màn thì tự dọn, không dồn lại',()=>{
  const G=A.G();
  G.legs=2;G.gulls.length=0;G.balls.length=0;G.apples=99;
  const V=A.V(), y=V.HORIZON-90;
  G.gulls.push({kind:'den',x:-60,y:y,y0:y,dir:-1,py:y,vyv:0,tilt:0,yGlide:y,
    sp:300,ph:0,wph:0,amp:0,hp:1,dive:false,flee:false,apple:false,tx:0,r:18});
  step(8);
  assert.strictEqual(A.G().gulls.filter(g=>g.kind==='den').length,0,'phải bị xoá khi ra khỏi màn');
});

T('mòng cướp được táo -> mất 1 quả',()=>{
  const G=A.G();
  G.legs=0;G.leg=.2;G.apples=5;G.gulls.length=0;G.balls.length=0;
  atBasket(G);step(3);
  assert.strictEqual(A.G().apples,4,'phải mất 1 quả');
  assert.ok(A.G().gulls[0]&&A.G().gulls[0].apple,'mòng bay đi với quả táo');
});

T('tạm dừng thì cả hành trình lẫn đồng hồ độ khó đều đứng',()=>{
  const G=A.G();
  A.setState('play');G.apples=5;step(5);
  const leg0=A.G().leg, tp0=A.G().tp;
  A.setState('pause');step(40);
  assert.strictEqual(A.G().leg,leg0,'leg đứng');
  assert.strictEqual(A.G().tp,tp0,'giờ chơi đứng — tạm dừng không được làm game khó thêm');
  A.setState('play');step(10);
  assert.ok(A.G().leg>leg0&&A.G().tp>tp0,'chạy tiếp sau khi tiếp tục');
});

T('hết táo -> kết thúc lượt, lưu điểm với lý do hết táo',()=>{
  const G=A.G();
  A.setMe({ten:'Người Test',sdt:'0912345678',token:null});
  A.setState('play');
  G.score=2460;G.apples=1;G.legs=1;G.leg=.4;G.gulls.length=0;G.balls.length=0;
  atBasket(G);step(3);
  assert.strictEqual(A.ST(),'over');
  const saved=JSON.parse(env.store['cbgt.scores']||'[]');
  const last=saved[saved.length-1];
  assert.strictEqual(last.diem,2460);
  assert.strictEqual(last.ketThuc,'het_tao');
  assert.strictEqual(last.dao,1);
});

T('chơi lại đặt lại 3 táo, điểm 0, đồng hồ độ khó về 0',()=>{
  A.startGame();step(2);
  const G=A.G();
  assert.strictEqual(G.apples,3);assert.strictEqual(G.score,0);
  assert.strictEqual(G.legs,0);assert.ok(G.tp<1,'tp phải reset');
  assert.strictEqual(A.ST(),'play');
});

T('cập Đảo Kho Báu: +1.000 điểm nhưng KHÔNG dừng lượt',()=>{
  const G=A.G();
  A.setState('play');
  G.legs=3;G.leg=0.9999;G.score=9000;G.apples=5;G.gulls.length=0;
  step(2);
  assert.strictEqual(A.ST(),'play','không có màn kết, chơi thẳng sang vòng 5');
  assert.strictEqual(A.G().legs,4);
  assert.strictEqual(A.vong(),5,'sang vòng 5');
  assert.strictEqual(A.G().score,9000+150*4+1000,'thưởng vòng + 1.000 kho báu');
  assert.strictEqual(A.G().apples,6,'+1 táo như mọi vòng');
  assert.ok(/KHO BÁU/.test(A.G().banner),'banner: '+A.G().banner);
});

T('chơi được qua vòng 8, 12 mà không bị chặn',()=>{
  const G=A.G();
  A.setState('play');
  [7,11,19].forEach(l=>{
    G.legs=l;G.leg=0.9999;G.apples=5;G.gulls.length=0;
    step(2);
    assert.strictEqual(A.ST(),'play','vòng '+(l+1)+' vẫn chơi tiếp');
    assert.strictEqual(A.G().legs,l+1);
  });
  G.legs=0;G.leg=0;
});

T('hết táo là cách duy nhất kết thúc lượt',()=>{
  const G=A.G();
  A.setMe({ten:'Người Test',sdt:'0912345678',token:null});
  A.setState('play');
  G.score=12800;G.apples=1;G.legs=9;G.leg=.3;G.gulls.length=0;G.balls.length=0;
  atBasket(G);step(3);
  assert.strictEqual(A.ST(),'over');
  const saved=JSON.parse(env.store['cbgt.scores']||'[]');
  const last=saved[saved.length-1];
  assert.strictEqual(last.ketThuc,'het_tao');
  assert.strictEqual(last.diem,12800);
  assert.strictEqual(last.dao,9,'đã qua 9 vòng');
});



function moi(){A.setMe({ten:'b',threads:'b',token:'t',conLuot:3});A.layout(844,390);A.startGame();return A.G();}
/* đẩy tới sát mốc rồi bước tiếp cho tới khi màn quà mở */
function toiMoc(G,diem){G.score=diem;for(let i=0;i<20&&A.ST()!=='qua';i++)step(1);}

console.log('\n-- Đảo Thiên Đường — mốc '+A.MOC_HUY()+' điểm --');

T('chưa đủ điểm thì không mở màn quà',()=>{
  const G=moi();G.score=A.MOC_HUY()-1;step(30);
  assert.strictEqual(A.ST(),'play');assert.strictEqual(A.QUA(),null);});

T('đủ điểm là vào màn quà ngay',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());
  assert.strictEqual(A.ST(),'qua');assert.ok(A.QUA());});

T('vào màn thì bầu trời sạch mòng, sạch đạn',()=>{
  const G=moi();A.spawnGull();A.spawnGull();G.score=A.MOC_HUY()+500;
  toiMoc(G,A.MOC_HUY()+500);
  assert.strictEqual(G.gulls.length,0);assert.strictEqual(G.balls.length,0);});

T('đồng hồ lượt chơi đứng yên suốt màn quà',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());
  const tp=G.tp,leg=G.leg;step(120);
  assert.strictEqual(G.tp,tp);assert.strictEqual(G.leg,leg);});

T('trời sáng hẳn trong màn quà dù đang vòng bão',()=>{
  const G=moi();G.legs=2;G.night=1;G.clear=0;
  toiMoc(G,A.MOC_HUY());step(180);
  assert.ok(G.night<.05,'night='+G.night);
  assert.ok(G.clear>.9,'clear='+G.clear);});

T('chặng đầu là "den", qua ~1,3 giây mới sang "cho"',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());
  assert.strictEqual(A.QUA().pha,'den');
  step(30);assert.strictEqual(A.QUA().pha,'den');
  step(60);assert.strictEqual(A.QUA().pha,'cho');});

T('đang "den" mà chạm thì không mở vội',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());
  A.chamQua();assert.strictEqual(A.QUA().pha,'den');});

T('chạm lúc "cho" là hộp bật nắp, pháo nổ, giấy bay',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);
  A.chamQua();
  const q=A.QUA();
  assert.strictEqual(q.pha,'no');
  assert.ok(q.phao.length>40,'phao='+q.phao.length);
  assert.ok(q.giay.length>100,'giay='+q.giay.length);});

T('Huy Suzy hiện dần rồi dừng đúng cỡ',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();
  assert.strictEqual(A.QUA().hien,0);
  step(20);assert.ok(A.QUA().hien>0&&A.QUA().hien<1);
  step(80);assert.strictEqual(A.QUA().hien,1);});

T('lời chúc hiện sau ảnh, không hiện cùng lúc',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();
  step(20);assert.strictEqual(A.QUA().chu,0,'chữ hiện quá sớm');
  step(140);assert.ok(A.QUA().chu>0);});

T('chạm sớm sau khi mở thì chưa đóng màn (tránh bấm vụt qua)',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();
  step(30);A.chamQua();
  assert.strictEqual(A.ST(),'qua');});

T('chạm sau ~2 giây thì về chơi tiếp',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();
  step(130);A.chamQua();
  assert.strictEqual(A.ST(),'play');assert.strictEqual(A.QUA(),null);});

T('chưa cứu thì Huy Suzy chưa có trên thuyền',()=>{
  const G=moi();
  assert.strictEqual(G.huyTren,false);
  G.score=A.MOC_HUY()-1;step(30);
  assert.strictEqual(G.huyTren,false,'mới đủ điểm thôi chưa tính là đã cứu');});

T('cứu xong thì Huy Suzy lên thuyền đi tiếp',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());
  assert.strictEqual(G.huyTren,false,'đang mở quà thì chưa lên');
  step(90);A.chamQua();
  assert.strictEqual(G.huyTren,false,'vừa mở hộp cũng chưa lên');
  step(130);A.chamQua();
  assert.strictEqual(G.huyTren,true,'đóng màn quà rồi mới lên thuyền');});

T('Huy Suzy ở lại trên thuyền tới hết lượt',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();step(130);A.chamQua();
  step(600);                                   /* 10 giây chơi tiếp */
  assert.strictEqual(G.huyTren,true,'không được biến mất giữa chừng');});

T('chỗ Huy Suzy đứng nằm gọn trên boong, không lấn ra ngoài mạn',()=>{
  const L=A.LAY();
  assert.ok(L.huy.dx>0,'không được thò ra ngoài mũi thuyền');
  assert.ok(L.huy.dx+L.huy.w<L.pirate.dx+L.pirate.w,'không được tràn qua nhân vật');
  assert.ok(L.huy.dy+L.huy.h>20,'đáy phải lọt xuống dưới mạn để thân thuyền che chỗ ảnh bị cắt');
  assert.ok(L.huy.dy>L.pirate.dy,'đỉnh đầu phải thấp hơn nhân vật');
  /* tỉ lệ khung phải khớp ảnh huy.webp (520x636), lệch là ảnh bị bóp méo */
  assert.ok(Math.abs(L.huy.w/L.huy.h-520/636)<0.02,
    'tỉ lệ khung '+(L.huy.w/L.huy.h).toFixed(3)+' lệch khỏi tỉ lệ ảnh');});

T('chơi lượt mới thì Huy Suzy không còn trên thuyền',()=>{
  let G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();step(130);A.chamQua();
  assert.strictEqual(G.huyTren,true);
  G=moi();
  assert.strictEqual(G.huyTren,false,'lượt mới phải cứu lại từ đầu');});

T('chơi tiếp thì có mấy giây miễn bị cướp táo',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();step(130);A.chamQua();
  assert.ok(G.grace>1,'grace='+G.grace);});

T('chơi tiếp thì điểm, táo, vòng giữ nguyên',()=>{
  const G=moi();G.apples=6;G.legs=2;
  toiMoc(G,A.MOC_HUY()+777);
  const d=G.score,ta=G.apples,v=G.legs;
  step(90);A.chamQua();step(130);A.chamQua();
  assert.strictEqual(G.score,d);assert.strictEqual(G.apples,ta);assert.strictEqual(G.legs,v);});

T('mỗi lượt chỉ mở quà một lần',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();step(130);A.chamQua();
  G.score=A.MOC_HUY()*2;step(60);
  assert.strictEqual(A.ST(),'play');assert.strictEqual(A.QUA(),null);});

T('chơi lượt mới thì mốc nạp lại',()=>{
  let G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();step(130);A.chamQua();
  G=moi();assert.strictEqual(G.quaHien,false);
  toiMoc(G,A.MOC_HUY());assert.strictEqual(A.ST(),'qua');});

T('pháo và giấy rơi hết chứ không đọng lại mãi',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);A.chamQua();
  step(60);const dinh=A.QUA().giay.length;
  step(420);
  assert.ok(A.QUA().giay.length<dinh*.35,'còn '+A.QUA().giay.length+'/'+dinh);});

T('hộp quà luôn nằm trên mặt nước ở mọi cỡ màn',()=>{
  [[844,390],[390,844],[1280,800],[360,640],[1024,1366]].forEach(([w,h])=>{
    A.layout(w,h);const V=A.V(),g=A.quaHinhHoc();
    assert.ok(g.by<=V.WATER+2,w+'x'+h+': hộp chìm, by='+g.by+' WATER='+V.WATER);
    assert.ok(g.iy-g.ih>-10,w+'x'+h+': ảnh tràn lên khỏi màn, đỉnh='+(g.iy-g.ih));
    assert.ok(g.iw<V.Wu*.95,w+'x'+h+': ảnh rộng quá màn');});});

T('phím Space mở được hộp trên máy tính',()=>{
  const G=moi();toiMoc(G,A.MOC_HUY());step(90);
  env.ev('win','keydown',{code:'Space',key:' ',target:null,preventDefault(){}});
  assert.strictEqual(A.QUA().pha,'no');});


console.log('\n'+pass+' ok, '+fail+' fail\n');
process.exit(fail?1:0);
