// @module: логика выбора языка, tr(), форматирование чисел (первую строку build.mjs срезает; исходник — legacy v93)

 const dictionary={...phoneText,...padText,...menuText,...raceText,...driverText,...onlineText};
 const order=['ru','en','de','fr','es','pt','ar','ja','zh'];
 const languages={
  ru:['Русский','РУС','ru'],en:['English','EN','en'],de:['Deutsch','DE','de'],
  fr:['Français','FR','fr'],es:['Español','ES','es'],pt:['Português (Brasil)','PT','pt-BR'],
  ar:['العربية','عربي','ar'],ja:['日本語','日本語','ja'],zh:['简体中文','中文','zh-Hans']
 };
 const key='minus34.v1.language', legacyKey='sever.desktop.language';
 const root=document.documentElement;
 function detect(){
   const list=[...(navigator.languages||[]),navigator.language];
   for(const name of list){
     const code=String(name||'').trim().toLowerCase().split(/[-_]/)[0];
     if(order.includes(code))return code;
   }
   return 'en';
 }
 let manual='',active='',decimal='.',words=Object.create(null);
 try{
   const stored=localStorage.getItem(key) ?? localStorage.getItem(legacyKey);
   if(order.includes(stored))manual=stored;
 }catch{}
 function tr(key,...values){
   const text=words[key]??key;
   if(!values.length)return text;
   return text.replace(/\{(\d+)\}/g,(_,i)=>String(values[i]));
 }
 function localNumber(n){return decimal==='.'?String(n):String(n).replace('.',decimal)}
 function unitText(n,unit){
   return localNumber(n)+(active==='ja'||active==='zh'?'':' ')+tr(unit);
 }
 function apply(){
   active=manual||detect();
   const column=order.indexOf(active)-1;
   words=Object.create(null);
   if(column>=0)for(const [k,row] of Object.entries(dictionary))words[k]=row[column];
   root.lang=languages[active][2];
   decimal=new Intl.NumberFormat(root.lang,{numberingSystem:'latn'}).formatToParts(1.1).find(x=>x.type==='decimal')?.value||'.';
   document.title='−34° · '+tr('Ралли и спринт')+' · v93 · Pioneer';
   document.getElementById('load').textContent=tr('Подготовка трассы…');
 }
 function select(code){
   manual=order.includes(code)?code:'';
   try{if(manual)localStorage.setItem(key,manual);else localStorage.removeItem(key);localStorage.removeItem(legacyKey)}catch{}
   apply();
 }
 apply();
 return {tr,localNumber,unitText,langCode:()=>active,has:k=>Object.hasOwn(dictionary,k),languages,
         selection:()=>manual,select,detect};
})();
