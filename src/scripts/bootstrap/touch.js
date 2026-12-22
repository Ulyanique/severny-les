// @module: touch bootstrap: выполняется до парсинга бандла (первую строку build.mjs срезает; исходник — legacy v93)

// Set up touch handling before parsing the game bundle and compiling shaders.
(()=>{
 const root=document.documentElement;
 if(!matchMedia('(pointer:coarse)').matches&&!(navigator.maxTouchPoints>0&&matchMedia('(hover:none)').matches))return;
 root.classList.add('handheld');
 const standalone=()=>root.classList.toggle('standalone',navigator.standalone===true||matchMedia('(display-mode:standalone)').matches);
 standalone();window.addEventListener('pageshow',standalone);
 const gameplay=e=>!e.target.closest?.('#intro,#languageBackdrop,#pause,#seatPanel,#mirrorPanel,#audioPanel,#lensPanel,dialog');
 // If the browser restores an already magnified tab, allow pinching it back.
 const stopZoom=e=>{if(e.cancelable&&gameplay(e)&&!(window.visualViewport?.scale>1.01))e.preventDefault()};
 for(const event of ['gesturestart','gesturechange'])document.addEventListener(event,stopZoom,{passive:false,capture:true});
 document.addEventListener('touchmove',e=>{
   if(e.touches.length>1||e.scale!=null&&e.scale!==1)stopZoom(e);
 },{passive:false,capture:true});
 // Keep pointer events for the pedals. Suppress only their synthesized clicks.
 document.addEventListener('touchend',e=>{
   if(e.target.closest?.('#touch,#stage')&&e.cancelable)e.preventDefault();
 },{passive:false});
})();
