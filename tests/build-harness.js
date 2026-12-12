'use strict';
/* Bóc phần <script> trong index.html ra thành một module Node chạy được,
   gắn thêm móc __api để test gọi thẳng vào hàm bên trong game.
   Nhờ vậy test luôn chạy đúng mã đang chạy thật, không phải bản sao chép. */
const fs=require('fs');
const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const m=html.match(/<script>([\s\S]*?)<\/script>/);
if(!m){console.error('khong thay <script>');process.exit(1);}
const hook=`
global.__api={startGame:startGame,layout:layout,setState:setState,fire:fire,resetRun:resetRun,
  spawnGull:spawnGull,pivot:pivot,endRun:endRun,toLanding:toLanding,formPanel:formPanel,
  ISLANDS:function(){return ISLANDS;},isl:isl,wind:wind,
  vong:vong,khoBau:khoBau,bao:bao,bac:bac,px_:px_,LAY:function(){return LAY;},
  G:function(){return GS;},ST:function(){return ST;},off:function(){return OFFLINE;},
  setMe:function(m){ME=m;},
  QUA:function(){return QUA;},chamQua:chamQua,batDauQua:batDauQua,
  MOC_HUY:function(){return MOC_HUY;},quaHinhHoc:quaHinhHoc,
  V:function(){return {K:K,Wu:Wu,Hu:Hu,WATER:WATER,HORIZON:HORIZON,shipX:shipX,
    BALLV:BALLV,GRAV:GRAV,narrow:narrow,portrait:portrait,LEG_SEC:LEG_SEC,APPLE_CAP:APPLE_CAP,
    BAND_TOP:BAND_TOP,BAND_BOT:BAND_BOT,Dif:Dif(),gloom:gloom()};}};
`;
const out=path.join(__dirname,'.harness.js');
fs.writeFileSync(out,m[1]+hook);
module.exports=out;
if(require.main===module)
  console.log('.harness.js dựng lại từ index.html:',(m[1].length+hook.length),'bytes');
