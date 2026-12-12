'use strict';
const $ = s => document.querySelector(s);
const tabs = JSON.parse($('#collection').textContent);
const byId = id => tabs.find(t => t.id === id);
const local = location.protocol === 'http:';
const field = $('textarea'), ask = $('#ask input'), mic = $('#mic');
let current, pending = [], notes = {}, latest = '', mode = '', generation = 0;
let context, recording, audio, controller, fallback = !local;
const drafts = {};
const storeKey = 'that-tab.notes.v1';
try { notes = JSON.parse(localStorage.getItem(storeKey)) || {}; } catch {}
function save() {
  try { localStorage.setItem(storeKey, JSON.stringify(notes)); }
  catch { $('#state').textContent = 'Storage blocked. Notes will last for this session.'; }
}
const noteFor = t => notes[t.id] ?? t.note;
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
function artwork(id, length) {
  const coast = id==='tide';
  const scene = {
    tide: `<defs><linearGradient id="sky"><stop offset=".33" stop-color="#ffebcc"/><stop offset="1" stop-color="#f6b68a"/></linearGradient></defs>
    <path fill="url(#sky)" d="M0 0H1000V380H0z"/>
    <circle cx="690" cy="155" r="85" fill="#ff8255"/>
    <path fill="#db9072" d="M493 248Q620 192 760 221L1000 166V270Z"/>
    <path fill="#69999a" d="M0 363Q300 369 510 259Q550 238 1000 238V380H0Z"/>
    ${repeat(19,i=>`<path stroke="#ffe0af" opacity=".77" stroke-width="3" d="M${623+Math.sin(i*7)*52} ${244+6*i}h${35+i%5*13}"/>`)}
    <path fill="#316877" d="M0 379Q280 342 500 340T1000 277V380H0Z"/>
    <path fill="#173e48" d="M585 380L760 287 787 257 861 245 918 216 1000 207V380Z"/>
    <path fill="#fff6dd" d="M822 258L838 105H866L883 258Z"/>
    <path fill="#bd5036" d="M835 136H870L874 174H831ZM826 210H878L881 244H823Z"/>
    <path fill="#153948" d="M829 111V104H875V111ZM834 80L852 63 870 80ZM849 64V53H853V64ZM848 120h7v11h-7ZM848 187h7v12h-7ZM798 229L816 214 832 229V259H798Z"/>
    <path stroke="#153948" stroke-width="5" fill="#ffdf75" d="M840 82H864V104H840Z"/>
    <path fill="none" stroke="#263d40" stroke-width="3" d="M525 94q12 -3 19 5q4 -10 15 -10M568 62q8 -1 12 5q5 -7 12 -6M555 133q9 -2 13 4q6 -7 13 -6"/> `,
    garden:repeat(Math.min(11,4+length),i=>{
      const y=180-(i*43)%110;
      return `<g transform="translate(${48+(i*111)%310} ${y})"><path stroke="#407052" fill="none" stroke-width="4" d="M0 0Q-15 48 0 ${305-y}"/><g fill="${['#f1a05c','#fdf8ea','#de7161','#a6a1d6'][i%4]}">${repeat(6,j=>`<ellipse cy="-22" rx="14" ry="21" transform="rotate(${60*j})"/>`)}</g><circle r="11" fill="#54412b"/></g>`;
    }),
    carbon:`<rect x="94" y="40" width="212" height="120" fill="#fffaf0"/><path d="M120 70h156M120 87h106" stroke="#a27f69" stroke-width="5"/><path fill="#354241" d="M55 110H345L380 262H20Z"/><rect x="34" y="110" width="332" height="20" rx="9" fill="#723e32"/>${repeat(24,i=>`<circle cx="${84+i%8*33}" cy="${155+Math.floor(i/8)*33}" r="12" fill="${i===length%24?'#ea804b':'#fff5df'}"/>`)}<rect x="119" y="240" width="162" height="10" fill="#fdf4db"/>`,
    color:repeat(5,i=>`<rect transform="rotate(9 200 150)" fill="${['#bed1db','#6bb2d4','#375fb2','#365883','#182e55'][i]}" x="${47+i*61}" y="${40+i%2*20}" width="64" height="212" rx="28" opacity=".91"/>`),
    moon:repeat(55,i=>`<circle cx="${i*137%400}" cy="${(i*i*19)%299}" r="${1+i%3*.45}" fill="white"/>`)+'<circle cx="200" cy="150" r="106" fill="#ffdfa4"/><circle cx="159" cy="127" r="104" fill="#18253f"/>',
    tea:'<ellipse cx="192" cy="247" rx="163" ry="22" fill="#d59565"/><circle cx="306" cy="163" r="46" stroke="#fff9ea" stroke-width="18" fill="none"/><path fill="#fff9ea" d="M67 122H311Q311 248 190 248T67 122"/><ellipse cx="189" cy="122" rx="122" ry="31" fill="#fff9ea"/><ellipse cx="189" cy="126" rx="110" ry="23" fill="#a7aa53"/><path fill="none" stroke="white" stroke-width="7" d="M156 85q25 -20 0 -40t0 -40M209 80q25 -20 0 -40"/>'
  };
  $('#art').innerHTML = `<svg viewBox="0 0 ${coast?'1000 380':'400 300'}" preserveAspectRatio="${coast?'none':'xMidYMid meet'}">${scene[id]}</svg>`;
}
function show(t) {
  current=t;
  pending=[];
  $('article').id=t.id;
  $('h1').textContent=t.title;
  $('small').textContent=t.tag;
  $('p').textContent=t.copy;
  $('#detail').textContent=t.detail;
  $('#address').textContent='local / '+t.path.slice(1);
  $('#note').textContent='Saved note · '+(noteFor(t)||'No note yet');
  $('#editor').hidden=true;
  $('#note').hidden=false;
  field.hidden=!['garden','carbon'].includes(t.id);
  field.value=drafts[t.id]||'';
  artwork(t.id,field.value.length);
  tabs.forEach((item,i)=>$('nav').children[i].setAttribute('aria-current',item===t));
}
tabs.forEach(t=>{
  const btn=document.createElement('button');
  btn.innerHTML=`<b aria-hidden="true" style="color:${t.color}">${t.icon}</b>${t.title}`;
  btn.onclick=()=>{ stopAll();show(t);if(!field.hidden) field.focus(); };
  $('nav').append(btn);
});
$('#edit').onclick=()=>{
  stopAll();
  $('#editor').hidden=false;
  $('#note').hidden=true;
  $('#editor input').value=noteFor(current);
  $('#editor input').focus();
};
$('#cancel').onclick=()=>show(current);
$('#editor').onsubmit=e=>{
  e.preventDefault();
  const s=$('#editor input').value;
  notes[current.id]=s.trim()?s:'';
  show(current);save();
};
function soundContext(){
  context ||= new AudioContext();
  if(context.state==='suspended') context.resume();
  return context;
}
field.oninput=e=>{
  drafts[current.id]=field.value;
  artwork(current.id,field.value.length);
  if(mode==='listening')return;
  const c=soundContext(), now=c.currentTime;
  const tone=(hz,duration,level,delay=0,type='sine')=>{
    const o=c.createOscillator(), gain=c.createGain(), start=now+delay;
    o.type=type;o.frequency.value=hz;
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.linearRampToValueAtTime(level,start+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    o.connect(gain).connect(c.destination);o.start(start);o.stop(start+duration);
  };
  if(current.id==='garden'){
    const f=261.63*2**([0,2,4,7,9,12,14,16,19][(e.data||' ').charCodeAt(0)%9]/12);
    tone(f,1.9,.19);tone(f*2,.8,.066);tone(f*3,.25,.022);
  }else{
    tone(143,.09,.18,0,'triangle');tone(1160,.035,.047,0,'square');
    tone(435,.055,.07,.038,'triangle');
    if(e.inputType==='insertLineBreak')tone(1440,.9,.1);
  }
};
function simple(text){
  const q=text.toLowerCase();
  const patterns={
    tide:/tide|sea\b|shore|coast|light ?house|low water|ocean|sunset/,
    carbon:/click|clack|mechanical|carbon|typewriter/,
    garden:/music|melod|piano|garden|flower|instrument|plays? notes/,
    color:/paint|colou?r|blue|pigment|swatch|palette/,
    tea:/\btea\b|brew|steep|sencha|kettle/,
    moon:/moon|night|star|astro|lunar/
  };
  let ids=tabs.filter(t=>patterns[t.id].test(q)).map(t=>t.id);
  if(!ids.length && /typ(e|ed|ing)|key(board|stroke)|makes? (a )?(sound|noise)/.test(q))ids=['carbon','garden'];
  const yes=/^(yes|yeah|yep|sure|ok|please|go ahead|open (it|that))\b/.test(q);
  const note=/\b(note|notes|why|saved|save|bookmark)\b/.test(q)&&!(/plays? notes/.test(q));
  const actions=[yes||/\b(open|show|switch|take me)\b/.test(q)?'open':'find'];
  if(note)actions.push('note');
  if(/^(no|nope|cancel|neither)\b/.test(q))actions.push('cancel');
  if(!ids.length && (yes||note))ids=pending.length?pending:[current.id];
  return {ids,actions,question:''};
}
function resolve(d,text){
  text=text.trim().replace(/\b(musical|clicky) won\b/i,'$1 one');
  const hint=simple(text);
  const choice=/^(the )?(clicky|musical|typewriter|piano)( one)?[.!? ]*$/i.test(text);
  if(choice && hint.ids.length===1)d={...hint,actions:['find']};
  if(/^(yes|yeah|yep|sure|ok|go ahead|open it)\b/i.test(text) && pending.length===1 && hint.actions.includes('note') && !hint.ids.some(id=>!pending.includes(id)))
    d={ids:pending.slice(),actions:['open','note']};
  if(!hint.ids.length && /\b(tickets?|airplanes?|flights?|airfares?|hotels?|bookings?)\b/i.test(text))
    d={ids:[],actions:['find']};
  const {ids,actions}=d;
  if(!Array.isArray(ids)||!ids.every(byId)||!Array.isArray(actions))throw Error();
  if(actions.includes('cancel')){pending=[];return 'Okay. I’ll leave this tab open.';}
  const yes=/^(yes|yeah|yep|sure|ok|go ahead|open it)\b/i.test(text);
  let matches=[...new Set(ids)];
  if(yes && pending.length && /^(yes|yeah|yep|sure|ok|go ahead|open it)[.,!? ]*(why did i save it( again)?[?!. ]*)?$/i.test(text))matches=[...pending];
  if(hint.ids.length===2 && hint.ids.includes('garden') && hint.ids.includes('carbon'))matches=hint.ids;
  if(!matches.length){pending=[];return 'I can’t find that in these six tabs. What else do you remember?';}
  if(matches.length>1){
    pending=matches;
    if(matches.length===2 && matches.includes('carbon')&&matches.includes('garden'))return 'Did it sound like a typewriter or a piano?';
    return d.question?.trim().endsWith('?')?d.question:'Which one did you mean? '+matches.map(id=>byId(id).title).join(' or ')+'?';
  }
  const t=byId(matches[0]);
  const read=actions.includes('note') || /why did i save|read (the |my |its )?note/i.test(text);
  if(yes || (actions.includes('open') && !/^(the )?(clicky|musical) one[.!? ]*$/i.test(text))){
    show(t);
    if(!field.hidden)field.focus();
  }else if(!read){
    pending=matches;
    return t.title+'. Want me to open it?';
  }
  pending=[];
  if(read)return noteFor(t)?'You wrote, “'+noteFor(t)+'”':'There’s no saved note for '+t.title+'.';
  return 'Opened '+t.title+'.';
}
function log(who,text){
  const row=document.createElement('div'), label=document.createElement('b');
  label.textContent=who;
  row.append(label,document.createTextNode(text));
  const box=$('#log');
  box.append(row);
  while(box.children.length>6)box.firstChild.remove();
  box.scrollTop=box.scrollHeight;
}
function setMode(value='',message=''){
  mode=value;
  $('#state').textContent=message||value|| (local?'Ready · English':'Text preview · Start the local server for voice');
  $('#status').textContent=fallback?'Local · Keyword search':'Local · Qwen3';
  $('#stop').disabled=!mode;
  $('#done').hidden=mode!=='listening';
  mic.classList.toggle('active',mode==='listening');
  mic.disabled=!local||!!mode;
  $('#replay').disabled=!latest||!!mode;
  ask.disabled=$('#send').disabled=!!mode;
  field.disabled=mode==='listening';
}
function release(){
  if(recording){
    recording.node.disconnect();
    recording.source.disconnect();
    recording.node.onaudioprocess=null;
    recording.stream.getTracks().forEach(t=>t.stop());
    recording=null;
  }
  if(audio){audio.pause();URL.revokeObjectURL(audio.src);audio=null;}
}
function stopAll(){
  generation++;
  controller?.abort();
  release();setMode();
}
async function post(path,data){
  controller=new AbortController();
  const response=await fetch('/'+path,{method:'POST',signal:controller.signal,
    body:path==='listen'?data:JSON.stringify(data)});
  if(!response.ok)throw Error();
  return path==='speak'?response.blob():response.json();
}
async function play(){
  stopAll();
  const id=generation;
  if(!local){log('That Tab',latest);return setMode('', 'Text replay · Voice needs the local server');}
  setMode('Preparing voice…');
  try{
    const wav=await post('speak',{text:latest});
    if(generation!==id)return;
    audio=new Audio(URL.createObjectURL(wav));
    audio.onended=()=>{if(generation===id)stopAll();};
    setMode('Speaking…');
    await audio.play();
  }catch{if(generation===id){release();setMode('','Voice unavailable · Check Piper or press Replay');}}
}
async function submit(text){
  text=text.trim();
  if(!text)return setMode('', 'No speech detected. Try again.');
  stopAll();
  const id=generation;
  setMode('Finding a tab…');log('You',text);
  try{
    if(!local)throw Error();
    const d=await post('decide',{text,current:current.id,pending});
    if(id!==generation)return;
    latest=resolve(d,text);fallback=false;
  }catch{
    if(id!==generation)return;
    fallback=true;latest=resolve(simple(text),text);
  }
  log('That Tab',latest);
  if(local)await play();else setMode();
}
$('#ask').onsubmit=e=>{e.preventDefault();const text=ask.value;ask.value='';submit(text);};
$('#stop').onclick=stopAll;
$('#replay').onclick=play;
function finished(seconds,last){
  return seconds>=60 || (last!==null?seconds-last>=2.5:seconds>=10);
}
async function done(){
  if(!recording)return;
  const {chunks,size,rate,last}=recording;
  release();
  if(last===null)return setMode('','No speech detected. Try again.');
  const id=generation;
  setMode('Transcribing…');
  const raw=new Float32Array(size);
  let offset=0;
  for(const chunk of chunks){raw.set(chunk,offset);offset+=chunk.length;}
  const ratio=rate/16000, pcm=new Int16Array(Math.floor(size/ratio));
  for(let i=0;i<pcm.length;i++){
    const a=Math.floor(i*ratio),b=Math.floor((i+1)*ratio);
    let sum=0;
    for(let j=a;j<b;j++)sum+=raw[j];
    pcm[i]=32767*Math.max(-1,Math.min(1,sum/(b-a)));
  }
  try{
    const result=await post('listen',pcm);
    if(id===generation)submit(result.text);
  }catch{if(id===generation)setMode('','Transcription failed · Check faster-whisper');}
}
$('#done').onclick=done;
mic.onclick=async()=>{
  stopAll();
  const id=generation;
  setMode('Waiting for microphone…');
  let stream;
  try{
    const c=soundContext();
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    if(generation!==id){stream.getTracks().forEach(t=>t.stop());return;}
    const source=c.createMediaStreamSource(stream),node=c.createScriptProcessor(2048,1,1);
    const r=recording={stream,source,node,chunks:[],size:0,rate:c.sampleRate,last:null};
    node.onaudioprocess=e=>{
      if(recording!==r)return;
      const samples=e.inputBuffer.getChannelData(0).slice();
      r.chunks.push(samples);r.size+=samples.length;
      const seconds=r.size/r.rate;
      if(samples.reduce((s,v)=>s+v*v,0)/samples.length>.0001)r.last=seconds;
      if(finished(seconds,r.last))done();
    };
    source.connect(node);node.connect(c.destination);
    setMode('listening','Listening… · 2.5 s pause');
  }catch{
    stream?.getTracks().forEach(t=>t.stop());
    if(id===generation){release();setMode('','Microphone unavailable. Check permission or type below.');}
  }
};
function start(){
  latest='';
  stopAll();show(tabs[0]);
  $('#log').replaceChildren();
  log('That Tab','Try asking “What was that site that made a sound when I typed?”');
}
$('#reset').onclick=()=>{
  if(!confirm('Restore all six original notes and clear this conversation?'))return;
  notes={};ask.value='';Object.keys(drafts).forEach(k=>delete drafts[k]);start();save();
};
window.addEventListener('pagehide',stopAll);
start();
