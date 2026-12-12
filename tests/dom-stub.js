/* DOM giả tối thiểu để chạy index.html trong Node */
module.exports = function(vw, vh, dp){
  const grad={addColorStop(){}};
  const ctxStub=new Proxy({},{get(t,k){
    if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>grad;
    if(k==='measureText')return ()=>({width:10});
    return (typeof k==='string')?(()=>{}):undefined;},set(){return true;}});
  const L={};
  const cache={};
  function mk(sel){
    const e={_sel:sel,style:{},innerHTML:'',textContent:'',value:'',checked:false,disabled:false,
      onclick:null,onsubmit:null,
      classList:{l:{},add(c){this.l[c]=1;},remove(c){delete this.l[c];},
        toggle(c,v){if(v)this.l[c]=1;else delete this.l[c];},contains(c){return !!this.l[c];}},
      addEventListener(n,f){(L[sel+'|'+n]=L[sel+'|'+n]||[]).push(f);},
      getBoundingClientRect(){return{left:0,top:0,width:vw,height:vh};},
      get clientWidth(){return vw;},get clientHeight(){return vh;},
      requestFullscreen(){},focus(){},scrollIntoView(){}};
    if(sel==='#cv'){e.getContext=()=>ctxStub;e.width=0;e.height=0;}
    return e;
  }
  const store={};
  global.localStorage={getItem:k=>(k in store?store[k]:null),
    setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
  global.document={querySelector:s=>(cache[s]=cache[s]||mk(s)),
    getElementById:s=>(cache['#'+s]=cache['#'+s]||mk('#'+s)),
    fullscreenElement:null,body:{style:{}}};
  global.window={addEventListener:(n,f)=>{(L['win|'+n]=L['win|'+n]||[]).push(f);},
    innerWidth:vw,innerHeight:vh,devicePixelRatio:dp};
  global.setTimeout=(f)=>{try{f();}catch(e){}return 0;};
  global.clearTimeout=()=>{};
  let frames=[];
  global.requestAnimationFrame=f=>{frames.push(f);};
  return {L,frames,el:s=>cache[s],store,
    ev:(sel,n,e)=>(L[sel+'|'+n]||[]).forEach(f=>f(e))};
};
