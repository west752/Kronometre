const $=id=>document.getElementById(id);
let mode='sw',running=false,base=0,start=0,laps=[],audio;
const ticks=[...Array(60)].map((_,i)=>{const l=document.createElementNS('http://www.w3.org/2000/svg','line');
  const a=i*Math.PI/30,r=i%5?89:85;
  l.setAttribute('x1',100+r*Math.sin(a));l.setAttribute('y1',100-r*Math.cos(a));
  l.setAttribute('x2',100+96*Math.sin(a));l.setAttribute('y2',100-96*Math.cos(a));
  $('ring').append(l);return l});
const elapsed=()=>base+(running?Date.now()-start:0);
const target=()=>['h','m','s'].reduce((t,id)=>t*60+Math.max(0,+$(id).value||0),0)*1000;
const pad=n=>String(n).padStart(2,'0');
function parts(t){const s=Math.floor(t/1000),h=Math.floor(s/3600);
  return [(h?pad(h)+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60),'.'+pad(Math.floor(t/10)%100)]}
function draw(){
  let t=elapsed();
  if(mode==='cd'){t=Math.max(0,target()-t);if(running&&t===0){running=false;base=target();alarm();buttons();save()}}
  const [a,b]=parts(t);$('big').textContent=a;$('ms').textContent=b;
  $('big').style.fontSize=a.length>5?'.82em':'';
  const n=mode==='sw'?Math.floor(t/1000)%60:Math.ceil(target()?t/target()*60:0);
  ticks.forEach((l,i)=>l.classList.toggle('on',i<n||(mode==='sw'&&i===n&&t>0)));
  document.title=running?a+' | Süre tutucu':'Süre tutucu';
}
function buttons(){
  const done=mode==='cd'&&base>0&&base>=target();
  $('go').textContent=running?'Duraklat':done?'Yeniden başlat':base?'Devam et':'Başlat';
  $('lap').hidden=mode!=='sw';$('lap').disabled=!running;
  $('set').hidden=$('presets').hidden=mode!=='cd'||running||base>0&&!done;
}
function toggle(){
  if(running){base=elapsed();running=false}
  else{
    if(mode==='cd'){if(!target())return;if(base>=target())base=0;
      try{audio=audio||new AudioContext();audio.resume()}catch(e){}}
    start=Date.now();running=true;
  }
  buttons();draw();save();
}
function reset(){running=false;base=0;laps=[];renderLaps();buttons();draw();save()}
function renderLaps(){
  const d=laps.map((t,i)=>t-(laps[i-1]||0)),min=Math.min(...d),max=Math.max(...d);
  $('laps').innerHTML='';
  d.forEach((x,i)=>{
    const li=document.createElement('li');
    if(d.length>1)li.className=x===min?'best':x===max?'worst':'';
    [(i+1)+'. tur','+'+parts(x).join(''),parts(laps[i]).join('')].forEach(v=>{const s=document.createElement('span');s.textContent=v;li.append(s)});
    $('laps').prepend(li);
  });
  $('csv').hidden=!laps.length;
}
function lap(){if(!running||mode!=='sw')return;laps.push(elapsed());renderLaps();save()}
function save(){try{localStorage.setItem('sure',JSON.stringify({mode,running,base,start,laps,v:['h','m','s'].map(i=>$(i).value),theme:document.documentElement.dataset.theme}))}catch(e){}}
function load(){try{const x=JSON.parse(localStorage.getItem('sure'));if(!x)return;
  ({mode,running,base,start,laps}=x);['h','m','s'].forEach((i,n)=>$(i).value=x.v[n]);
  if(x.theme)document.documentElement.dataset.theme=x.theme;
  $('tSw').setAttribute('aria-pressed',mode==='sw');$('tCd').setAttribute('aria-pressed',mode==='cd')}catch(e){}}
function alarm(){
  if(!audio)return;
  for(let i=0;i<6;i++){const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+i*.4;
    o.frequency.value=880;g.gain.value=.25;o.connect(g).connect(audio.destination);o.start(at);o.stop(at+.2)}
}
function setMode(x){mode=x;$('tSw').setAttribute('aria-pressed',x==='sw');$('tCd').setAttribute('aria-pressed',x==='cd');reset()}
function full(){const d=document;(d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen?.())?.catch(()=>{})}
$('tSw').onclick=()=>setMode('sw');$('tCd').onclick=()=>setMode('cd');
$('go').onclick=toggle;$('reset').onclick=reset;$('lap').onclick=lap;$('full').onclick=full;
$('set').oninput=()=>{base=0;buttons();draw();save()};
$('theme').onclick=()=>{const r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=dark?'light':'dark';save()};
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(k===' '){e.preventDefault();if(!e.repeat)toggle()}else if(k==='l')lap();else if(k==='r')reset();else if(k==='f')full();
});
addEventListener('keyup',e=>{if(e.key===' '&&e.target.tagName==='BUTTON')e.preventDefault()});
setInterval(()=>{if(running)draw()},30);
load();renderLaps();buttons();draw();
document.querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>{$('h').value=0;$('m').value=b.dataset.min;$('s').value=0;base=0;buttons();draw();save()});
$('csv').onclick=()=>{const rows=['Tur,Tur süresi,Toplam',...laps.map((t,i)=>[i+1,parts(t-(laps[i-1]||0)).join(''),parts(t).join('')].join(','))];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv'}));a.download='turlar.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
