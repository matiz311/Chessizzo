'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const san=m=>m.replace(/^[KQRBN]|(?<==)[QRBN]/g,c=>({K:'R',Q:'D',R:'T',B:'A',N:'C'})[c]);
const colour=g=>g.white?'Bianco':'Nero', outcome=g=>['Persa','Patta','Vinta'][g.score+1];
const tag=g=>'<span class="tag '+['loss','','win'][g.score+1]+'">'+outcome(g)+'</span>';
const enemy=g=>g.names[+g.white], rating=g=>g.ratings[+!g.white];
const tc=t=>t.startsWith('1/')?Number(t.slice(2))/86400+' g/mossa':/^\d+(\+\d+)?$/.test(t)?(+t.split('+')[0]/60).toLocaleString('it')+(t.includes('+')?'+'+t.split('+')[1]:' min'):t;
const number=n=>Math.ceil(n[2]/2)+(n[2]%2?'. ':'… ')+san(n[0]);
const val=x=>typeof x==='number'?Math.max(-1000,Math.min(1000,x)):String(x).includes('-')?-1000:1000;
const fmt=x=>typeof x==='number'?(x>0?'+':'')+(x/100).toFixed(2).replace('.',','):x==null?'—':x==='#'||x==='-#'?'Matto':x.replace('#-','−M').replace('#','M');
const dot=w=>'<i class="dot '+(w?'':'black')+'"></i> ';
const pad=n=>String(n).padStart(2,'0');
let practice=false;
let all,g,nodes,id,tab=0,flip=false,engine,selection='',custom=[],timer,focus,base,original,graph;
/* REVIEW */
function gameList(){
 const q=$('search').value.toLowerCase(),side=$('side').value,res=$('outcome').value;
 let date='',html='',count=0;
 for(const x of all){
  if((side&&side!==colour(x))||(res&&res!==outcome(x))||![enemy(x),x.eco,x.opening,x.local,x.theme,san(x.nodes[1][0])].join(' ').toLowerCase().includes(q))continue;
  if(date!==x.local.slice(0,10)){date=x.local.slice(0,10);html+='<div class="day">'+date+'</div>'}
  count++;
  html+='<button class="game '+(x===g?'chosen':'')+'" data-game="'+x.id+'"><span class="row"><b>'+dot(x.white)+esc(enemy(x))+'</b>'+tag(x)+'</span><span class="cut">'+esc(x.opening)+'</span><small>'+x.local.slice(11,16)+' · '+esc(tc(x.tc))+' · '+Math.floor(x.main.length/2)+' mosse</small></button>';
 }
 $('count').textContent=count;
 $('games').innerHTML=html||'<p class="empty">Nessuna partita corrisponde ai filtri.</p>';
}
function compute(x){
 let hits=0,mine=0,priority=0;
 for(let p=x.white?1:2;p<x.main.length;p+=2){
  const a=x.nodes[x.main[p-1]],b=x.nodes[x.main[p]];
  const loss=(val(a[4])-val(b[4]))*(x.white?1:-1);
  mine++;
  if(loss>=150)hits++;
  const weight=a[6].length>1?loss+((a[4]===(x.white?'#1':'#-1')&&!b[0].endsWith('#'))?2000:0):-1;
  if(weight>priority){priority=weight;x.key=p}
 }
 x.hits=hits;x.mine=mine;x.key=x.focus||x.key||x.main.findIndex(i=>x.nodes[i][6].length>1)+1||1;
 x.variations=x.nodes.reduce((v,n)=>v+Math.max(0,n[6].length-1),0)
}
function pick(x,idx=1){
 stop();g=x;nodes=x.nodes;flip=!x.white;tab=0;focus=g.key;
 $('archive').close();view(false);gameList();
 $('open').innerHTML=icon('archive')+'<span>Archivio</span><b>'+all.length+'</b>';
 $('evaluation').setAttribute('aria-valuemax',g.main.length-1);
 $('date').textContent=g.local.slice(0,16)+' · Roma';$('result').innerHTML=tag(g);
 $('opening').textContent=g.opening;
 $('meta').textContent=[g.eco,tc(g.tc),Math.floor(g.main.length/2)+' mosse'].join('  ·  ');
 $('source').href=g.url;$('branchTab').textContent='Varianti '+g.variations;
 const points=g.main.map((k,p)=>[p/(g.main.length-1)*1000,50-45*Math.tanh(val(nodes[k][4])/350)].join(',')).join(' ');
 graph='<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><polygon points="0,50 '+points+' 1000,50" fill="#9bcf72" fill-opacity=".29"/><path d="M0 50H1000" stroke="#778390" stroke-width="2"/><polyline points="'+points+'" fill="none" stroke="#b7e783" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';
 go(nodes[idx]?idx:0);window.scrollTo(0,0)
}
function historyOf(target){
 const a=[];while(target){a.push(target);target=nodes[target][1]}return a.reverse()
}
function go(k,keep=false){
 if(!keep)stop();
 if(k==null)return;
 comparison=null;practice=false;id=k;custom=[];selection='';engine=new Chess();
 base=0;original=0;
 for(const i of historyOf(id)){
  engine.move(nodes[i][0]);
  if(g.main[nodes[i][2]]===i){base=i;original=i}
  else if(original===base)original=g.main[nodes[base][2]+1]??base;
 }
 if(location.hash!=='#'+g.id+'/'+id)location.hash=g.id+'/'+id;
 render();
}
function owner(i){
 const n=nodes[i];return n[2]%2===1?0:1
}
function draw(lastMove){paintBoard(lastMove,engine,selection,flip,$('board'))}
// One tab stop per board. Arrow directions follow the displayed orientation.
for(const board of [$('board'),$('vgBoard')]){
 board.setAttribute('role','group');
 board.setAttribute('aria-description','Frecce per spostarti, Invio per selezionare la partenza e poi la destinazione.');
 board.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  const cells=Array.from(board.children),i=cells.indexOf(e.target);
  if(i<0)return;
  const next={ArrowUp:i-8,ArrowDown:i+8,ArrowLeft:i%8?i-1:i,ArrowRight:i%8===7?i:i+1}[e.key];
  if(!cells[next])return;
  e.target.tabIndex=-1;cells[next].tabIndex=0;cells[next].focus()
 });
}
function paintBoard(lastMove,engine,selection,flip,target){
 const active=target.contains(document.activeElement)?document.activeElement.dataset.square:null;
 const cursor=active||selection||lastMove?.to||(flip?'e7':'e2');
 const grid=engine.board().flat();if(flip)grid.reverse();
 const legal=selection?engine.moves({square:selection,verbose:true}):[];
 let html='';
 grid.forEach((p,i)=>{
  const file='abcdefgh'[flip?7-i%8:i%8],rank=flip?1+(i>>3):8-(i>>3),sq=file+rank;
  let cls='sq'+((i%8+(i>>3))%2?' dark':'');
  if(lastMove&&(sq===lastMove.from||sq===lastMove.to))cls+=' moved';
  if(selection===sq)cls+=' pick';
  if(legal.some(m=>m.to===sq))cls+=' legal'+(p?' capture':'');
  if(p&&p.type==='k'&&engine.turn()===p.color&&engine.isCheck())cls+=' check';
  html+='<button tabindex="'+(sq===cursor?0:-1)+'" aria-pressed="'+(selection===sq)+'" class="'+cls+'" data-square="'+sq+'" aria-label="'+sq+(p?' '+({k:'Re',q:'Donna',b:'Alfiere',n:'Cavallo',r:'Torre',p:'Pedone'})[p.type]+' '+(p.color==='w'?'bianco':'nero'):'')+'">'+
   (p?'<svg viewBox="0 0 45 45"><use href="#piece'+(p.color==='w'?p.type.toUpperCase():p.type)+'"/></svg>':'')+
   (i%8===0?'<i>'+rank+'</i>':'')+(i>=56?'<span>'+file+'</span>':'')+'</button>';
 });target.innerHTML=html;
 if(active)target.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
}
function clock(w){
 if(comparison||custom.length||id!==base||g.tc.startsWith('1/'))return '—';
 let p=nodes[id][2];if(p%2!==+w)p--;
 const s=p>0?nodes[g.main[p]][5]:Number(g.tc.split('+')[0]);
 if(s==null||!isFinite(s))return '—';
 return Math.floor(s/60)+':'+pad(Math.floor(s%60))
}
function showPlayer(el,w){
 $(el).classList.toggle('live',(engine.turn()==='w')===w&&!engine.isGameOver());
 $(el).innerHTML=dot(w)+esc(g.names[+!w])+' <small>'+esc(g.ratings[+!w])+'</small><time>'+clock(w)+'</time>'
}
function preview(k){
 const a=[];while(k&&a.length<5){a.push(san(nodes[k][0]));k=nodes[k][6][0]}return a.join(' ')
}
function choice(k,title){return '<button data-go="'+k+'">'+title+' '+esc(number(nodes[k]))+'</button>'}
function render(){
 $('details').classList.remove('training');
 const n=nodes[id],trial=custom.length>0,alt=id!==base;
 const hist=engine.history({verbose:true}),last=hist.at(-1);
 draw(last);showPlayer('top',flip);showPlayer('bottom',!flip);
 $('first').disabled=$('prev').disabled=!id&&!trial;
 $('auto').disabled=$('last').disabled=$('next').disabled=trial||!n[6].length;
 $('back').hidden=!(alt||trial);
 $('position').textContent=(trial?'Prova libera':alt?'Variante':id===g.main.at(-1)?'Fine partita':'Partita')+' · '+(engine.isCheckmate()?'Scacco matto':engine.isStalemate()?'Stallo':engine.isDraw()?'Patta':(engine.turn()==='w'?'Muove il Bianco':'Muove il Nero'));
 $('value').textContent=trial||alt?'Fuori linea':fmt(n[4]);
 const x=nodes[base][2]*1000/(g.main.length-1);
 $('evaluation').setAttribute('aria-valuenow',nodes[base][2]);
 $('evaluation').setAttribute('aria-valuetext',base?number(nodes[base]):'Inizio');
 $('evaluation').innerHTML=graph+'<path d="M'+x+' 0v100" stroke="#ffc669" stroke-width="6"/></svg>';
 $('label').textContent=trial?'Prova · '+san(last.san):alt?'Variante · '+number(n):id?number(n):'Analisi della partita';
 $('focus').innerHTML=icon('target')+(id===g.main[focus-1]&&!trial?'Mostra giocata':'Posizione chiave');
 const errors=g.main.slice(1).filter((k,i)=>i%2===+!g.white&&['error','blunder','miss'].includes(g.coach[i].grade));
 const nextError=errors.find(k=>nodes[k][2]>nodes[base][2]);
 $('skip').hidden=!errors.length||errors.length===1&&errors[0]===id;
 $('skip').innerHTML=(nextError?'Prossimo errore':'Primo errore')+icon('skip');
 $('skip').onclick=()=>{tab=0;go(nextError??errors[0])};
 const text=trial?'Prova altre mosse o torna alla linea salvata. La prova non cambia la partita.':n[3]||
  (alt?(n[6].length?'Segui la variante con la freccia avanti.':'Fine variante. Torna in partita o continua sulla scacchiera.'):
   (!n[6].length?outcome(g)+' · '+termination(g):id===g.main[focus-1]?g.theme||'Confronta le continuazioni disponibili.':id?('Valutazione del Bianco da '+fmt(nodes[n[1]][4])+' a '+fmt(n[4])+'.'):'Tocca la posizione chiave per confrontare la partita con le varianti.'));
 $('comment').textContent=text;
 let options='';
 if(!trial&&(alt||!id||id===g.main[focus-1])){
  if(n[6].length>1)options=n[6].map((k,j)=>choice(k,j?'→':(alt?'Linea':'Giocata'))).join('');
  if(alt&&nodes[n[1]][6].length>1)options+=nodes[n[1]][6].filter(k=>k!==id).map(k=>choice(k,'Al posto di '+san(n[0])+' →')).join('');
  if(!id)options='<button data-go="'+g.main[focus-1]+'">'+esc(g.theme||'Da rivedere')+' · '+Math.ceil(focus/2)+'</button>';
  if(id&&!alt&&options)options='<small>Prossima mossa</small>'+options;
  if(alt&&n[6].length===1)options+=choice(n[6][0],'Prosegui →');
 }
 if(!trial&&!alt&&id&&n[2]===focus){
  options=nodes[n[1]][6].filter(k=>k!==id).map(k=>choice(k,'Prova')).join('');
 }
 let match=-1;
 if(!trial&&!alt&&g.white){
  const prefix=g.main.slice(1,n[2]+1).map(k=>nodes[k][0]).join(' ');
  match=lessons.findIndex(v=>v.start===prefix);
  if(match>=0)options='<button id="linkedLesson">Allenati · Van Geet '+(match+1)+'</button>'+options;
 }
 $('branches').innerHTML=options;
 if($('linkedLesson'))$('linkedLesson').onclick=()=>showVG(match);
 coach(n,trial||alt,last);
 lines();
}
function termination(x){
 if(/checkmate/.test(x.end))return 'scacco matto';
 if(/stalemate/.test(x.end))return 'stallo';
 if(/resignation/.test(x.end))return 'abbandono';
 if(/abandoned/.test(x.end))return 'partita abbandonata';
 if(/time/.test(x.end))return 'tempo scaduto';
 return x.end
}
function lines(){
 let html='';
 ['lineTab','branchTab','noteTab'].forEach((v,i)=>{
  $(v).classList.toggle('selected',tab===i);
  $(v).setAttribute('aria-pressed',String(tab===i));
 });
 if(tab===0){
  for(let p=1;p<g.main.length;p+=2){
   html+='<div class="pair"><small>'+Math.ceil(p/2)+'</small>';
   for(const i of g.main.slice(p,p+2)){
    const n=nodes[i],v=nodes[n[1]][6].length-1;
    html+='<button data-go="'+i+'" class="'+(original===i?'active':'')+'">'+esc(san(n[0]))+badge(g.coach[n[2]-1].grade)+'</button>';
   }html+='</div>';
  }
 }else{
  const ids=nodes.map((_,i)=>i).filter(i=>tab===1?nodes[i][6].length>1:nodes[i][3]&&!nodes[i][3].startsWith('Linea di Stockfish'));
  for(const k of ids){
   const n=nodes[k],first=n[6][0];
   if(tab===1){
    for(const v of n[6].slice(1))html+='<button class="entry '+(id===v?'active':'')+'" data-go="'+v+'">'+esc(number(nodes[first]))+' → '+esc(preview(v))+'<p>'+(g.main[n[2]]===k?'Dalla partita':'Dentro una variante')+' · '+(nodes[v][3].startsWith('Linea di Stockfish')?'Stockfish 19':'Analisi commentata')+'</p></button>';
   }else html+='<button class="entry '+(id===k?'active':'')+'" data-go="'+k+'">'+(k?esc(number(n)):'Sintesi')+'<p>'+esc(n[3])+'</p></button>';
  }
 }
 $('lines').innerHTML=html||'<p class="empty">Nessuna nota aggiuntiva. Puoi consultare le valutazioni e le varianti disponibili.</p>';
 const a=$('lines').querySelector('.active');if(a)$('lines').scrollTop+=a.getBoundingClientRect().top-$('lines').getBoundingClientRect().top-$('lines').clientHeight/2+20;
}
function stop(){clearInterval(timer);timer=null;$('auto').classList.remove('paused');$('auto').title='Riproduci';$('auto').setAttribute('aria-label','Riproduci')}
function previous(){stop();if(comparison)return stepLine(comparison.at-1);if(custom.length){engine.undo();custom.pop();selection='';render()}else go(nodes[id][1])}
function next(keep=false){if(comparison)return stepLine(comparison.at+1,keep);if(!custom.length)go(nodes[id][6][0],keep);if(!nodes[id][6].length)stop()}
function exercise(){
 $('details').classList.add('training');$('delta').replaceChildren();
 $('coach').replaceChildren();$('label').className='';practice=true; stop();selection='';draw(engine.history({verbose:true}).at(-1));
 $('label').textContent='Allenamento · matto in una';
 $('comment').textContent='Trova il matto sulla scacchiera. Tocca il pezzo e poi la casa di arrivo.';
 $('branches').innerHTML='<button id="solution">Mostra soluzione</button>';
 $('solution').onclick=()=>{
  const answers=g.mates.find(a=>a[0]===id)[2];
  const k=nodes[id][6].find(i=>answers.includes(nodes[i][0]));
  if(k!=null)go(k);else move(engine.moves({verbose:true}).find(m=>answers.includes(m.san)));
 };
 $('lines').innerHTML='<div class="empty">Le mosse sono nascoste durante la prova. Per uscire, torna in partita.</div>';
 $('back').hidden=false;
}
function move(m){
 if(practice&&!m.san.endsWith('#')){
  selection='';draw(engine.history({verbose:true}).at(-1));
  $('comment').textContent=san(m.san)+' non dà matto. Cerca un altro scacco e controlla le case di fuga.';
  return;
 }
 const solved=practice;practice=false;
 const found=nodes[id][6].find(k=>nodes[k][0]===m.san);
 if(!custom.length&&found!=null){go(found);if(solved)$('label').textContent='Matto trovato · '+san(m.san);return}
 custom.push(engine.move(m.san));selection='';render();if(solved)$('label').textContent='Matto trovato · '+san(m.san)
}
$('board').onclick=e=>{
 if(comparison)return;
 const sq=e.target.closest('[data-square]')?.dataset.square;if(!sq||engine.isGameOver())return;
 stop();
 const list=selection?engine.moves({square:selection,verbose:true}).filter(m=>m.to===sq):[];
 if(list.length>1){
  $('promotion').showModal();$('promotion').onclick=ev=>{if(ev.target.value){$('promotion').close();move(list.find(m=>m.promotion===ev.target.value))}}
 }else if(list.length)move(list[0]);
 else{selection=sq!==selection&&engine.get(sq)?.color===engine.turn()?sq:'';draw(engine.history({verbose:true}).at(-1))}
};
$('auto').onclick=()=>{if(timer)return stop();$('auto').classList.add('paused');$('auto').title='Pausa';$('auto').setAttribute('aria-label','Pausa');timer=setInterval(()=>next(true),1050)};
$('prev').onclick=previous;$('next').onclick=()=>next();$('first').onclick=()=>comparison?stepLine(0):go(0);
$('last').onclick=()=>{if(comparison)return stepLine(comparison.pv.length);let k=id;while(nodes[k][6].length)k=nodes[k][6][0];go(k)};
$('flip').onclick=()=>{flip=!flip;if(comparison)return stepLine(comparison.at);render();if(practice)exercise()};$('back').onclick=()=>go(custom.length?id:original);
$('focus').onclick=()=>{tab=0;go(g.main[id===g.main[focus-1]?focus:focus-1])};
$('evaluation').onclick=e=>{const r=$('evaluation').getBoundingClientRect();go(g.main[Math.round((g.main.length-1)*Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)))])};
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([g.pgn],{type:'application/x-chess-pgn'}));a.download=g.id+'.pgn';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
for(const k of ['search','side','outcome'])$(k).oninput=gameList;
$('open').onclick=()=>{
 stop();$('archive').showModal();
 $('archive').querySelector('.chosen')?.scrollIntoView({block:'nearest'});
};
$('archive').onclick=e=>{
 if(e.target!==$('archive'))return;
 const r=e.target.getBoundingClientRect();
 if(e.clientX>r.right||e.clientX<r.left||e.clientY<r.top||e.clientY>r.bottom)$('archive').close()
};
$('close').onclick=()=>$('archive').close();
['lineTab','branchTab','noteTab'].forEach((v,i)=>$(v).onclick=()=>{if(!practice){tab=i;lines()}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go],[data-game]');if(!b)return;
 if(b.dataset.game){
  pick(all.find(x=>x.id===b.dataset.game),Number(b.dataset.pos??1));
  if(b.hasAttribute('data-drill'))exercise();
 }else{
  const fromList=$('lines').contains(b)&&e.detail===0;
  const fromComparison=b.classList.contains('return')&&e.detail===0?comparison?.role:null;
  go(Number(b.dataset.go));
  if(fromComparison!=null)$('coach').querySelector('.r'+fromComparison)?.focus({preventScroll:true});
  if(fromList)$('lines').querySelector('.active')?.focus({preventScroll:true});
  if(innerWidth<=790&&$('board').getBoundingClientRect().top<0)$('play').scrollIntoView();
 }
});
document.addEventListener('keydown',e=>{
 if($('criteria').open||$('archive').open)return;
 if(e.key==='Escape'&&comparison&&!$('studio').hidden){const role=comparison.role;go(id);$('coach').querySelector('.r'+role)?.focus();return}

 if($('studio').hidden||$('promotion').open||/INPUT|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey)return;
 if(e.target===$('evaluation')){
  const p=nodes[base][2],last=g.main.length-1;
  const to={ArrowRight:p+1,ArrowUp:p+1,ArrowLeft:p-1,ArrowDown:p-1,Home:0,End:last}[e.key];
  if(to!==undefined){e.preventDefault();go(g.main[Math.max(0,Math.min(last,to))])}
  return
 }
 if(e.key==='ArrowRight')next();if(e.key==='ArrowLeft')previous();
});
function markNavigation(){
 for(const button of document.querySelectorAll('nav button')){
  if(button.classList.contains('selected'))button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
}
function view(stats){
 stop();$('vg').hidden=true;$('vgTab').classList.remove('selected');
 if(location.hash.startsWith('#van-geet')&&g)history.replaceState(null,'','#'+g.id+'/'+id);
 $('studio').hidden=stats;$('progress').hidden=!stats;
 $('stats').classList.toggle('selected',stats);$('review').classList.toggle('selected',!stats);
 markNavigation();
 if(stats)report()
}
$('stats').onclick=()=>view(true);$('review').onclick=()=>view(false);
function metrics(xs){
 const wins=xs.filter(x=>x.score===1).length,loss=xs.filter(x=>x.score===-1).length,draw=xs.length-wins-loss;
 const hits=xs.reduce((s,x)=>s+x.hits,0),mine=xs.reduce((s,x)=>s+x.mine,0);
 return [wins,draw,loss,Math.round((wins+draw/2)/xs.length*100)+'%',mine?(100*hits/mine).toFixed(1).replace('.',','):'—']
}
function report(){
 const xs=all.filter(x=>x.tc===$('rhythm').value&&(!$('period').value||x.local.slice(3,10)===$('period').value)&&(!$('colour').value||colour(x)===$('colour').value));
 if(!xs.length){$('reports').innerHTML='<div class="card">Nessuna partita per questa combinazione di filtri.</div>';return}
 const [w,d,l,points,rate]=metrics(xs),stats=[['Partite',xs.length],['Vinte · patte · perse',w+' · '+d+' · '+l],['Punti ottenuti',points],['Cali ogni 100 mosse',rate]];
 const split='<div class="split" aria-hidden="true">'+[w,d,l].map(n=>'<i style="flex:'+n+'"></i>').join('')+'</div>';
 let html='<div class="metrics">'+stats.map(([a,b],i)=>'<div class="card"><small>'+a+'</small><b>'+b+'</b>'+(i===1?split:'')+'</div>').join('')+'</div>';
 const chances=xs.flatMap(x=>x.mates.map(m=>[x,...m]));
 const missed=chances.filter(a=>!a[2]);
 if(chances.length){
  html+='<div class="card"><h2>Matto in una · '+(chances.length-missed.length)+' su '+chances.length+' trovati</h2><small>Ogni posizione con un matto immediato conta una volta. Riprova quelli sfuggiti senza vedere la soluzione.</small><div class="drills">';
  for(const [x,k] of missed)html+='<button class="chip" data-drill data-game="'+x.id+'" data-pos="'+k+'">'+esc(enemy(x))+' · '+x.local.slice(0,5)+' · mossa '+(1+Math.floor(x.nodes[k][2]/2))+' →</button>';
  html+='</div></div>';
 }
 if(xs.length>=10){
  const before=metrics(xs.slice(5,10)),after=metrics(xs.slice(0,5));
  html+='<div class="card"><h2>Ultime 5 partite a confronto</h2><table><tr><th>Periodo</th><th>Punti</th><th>Cali / 100 mosse</th></tr><tr><td>Ultime 5</td><td>'+after[3]+'</td><td>'+after[4]+'</td></tr><tr><td>5 precedenti</td><td>'+before[3]+'</td><td>'+before[4]+'</td></tr></table><small>Il confronto usa i filtri selezionati. Un campione così piccolo può oscillare molto.</small></div>';
 }
 const recent=xs.slice(0,20).reverse(),values=recent.map(x=>+rating(x)).filter(Number.isFinite),min=Math.min(...values),max=Math.max(...values);
 html+='<div class="card"><h2>Rating Chess.com · '+esc(tc(xs[0].tc))+'</h2><small>Valore riportato nei PGN, in ordine di inizio. Seleziona una barra per aprire la partita.</small><div class="trend">';
 for(const x of recent){
  const v=+rating(x),height=Number.isFinite(v)?24+99*(v-min)/Math.max(1,max-min):0;
  html+='<button data-game="'+x.id+'" title="'+esc(x.local+' · '+enemy(x)+' · '+outcome(x))+'">'+esc(rating(x))+'<i class="'+['red','grey','green'][x.score+1]+'" style="height:'+height+'px"></i>'+x.local.slice(0,5)+'<br>'+x.local.slice(11,16)+'</button>';
 }
 html+='</div><small>Ultime '+recent.length+' partite · verde per le vittorie, grigio per le patte, rosso per le sconfitte. Scala adattata ai valori disponibili.</small></div>';
 const groups=new Map();
 for(const x of xs){const k=x.eco+' · '+x.opening+' · '+colour(x);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
 html+='<div class="card"><h2>Confronto per apertura e colore</h2><table><tr><th>Apertura</th><th>Partite</th><th>V / P / S</th><th>Punti</th><th>Cali / 100</th></tr>';
 for(const [k,v] of groups){const [w,d,l,p,r]=metrics(v);html+='<tr><td>'+esc(k)+'</td><td>'+v.length+'</td><td>'+w+' / '+d+' / '+l+'</td><td>'+p+'</td><td>'+r+'</td></tr>'}
 html+='</table></div><div class="card"><h2>Partita per partita</h2><small>Seleziona il momento da rivedere per tornare alla posizione prima della tua mossa.</small><table><tr><th>Inizio</th><th>Avversario</th><th>Esito</th><th>Cali / mosse tue</th><th>Da rivedere</th></tr>';
 for(const x of xs){html+='<tr><td>'+x.local+'</td><td>'+dot(x.white)+esc(enemy(x))+'</td><td>'+tag(x)+'</td><td>'+x.hits+' / '+x.mine+'</td><td><button data-game="'+x.id+'" data-pos="'+x.main[x.key-1]+'">'+esc(number(x.nodes[x.main[x.key]]))+' · '+esc(x.theme||'Confronta le mosse')+' →</button></td></tr>'}
 html+='</table></div><div class="card"><h2>Come leggere i dati</h2><p>Una vittoria vale un punto, una patta mezzo. Un calo indica che la valutazione di Stockfish per Matteo scende di almeno 1,5 pedoni dopo la sua mossa. Il calcolo limita i valori a ±10 e tratta il matto come ±10. Una vittoria più lenta può quindi passare inosservata. Un valore più basso indica meno cali.</p><p>Il rating è quello del singolo PGN. Confronta partite allo stesso ritmo e considera il livello degli avversari. Pochi incontri non bastano a stabilire una tendenza.</p></div>';
 $('reports').innerHTML=html
}
function fromHash(){
 if(location.hash.startsWith('#van-geet')){
   const hash=location.hash;
   if(!g){history.replaceState(null,'','#'+all[0].id+'/1');pick(all[0]);history.replaceState(null,'',hash)}
   showVG(Number(hash.split('/')[1]||1)-1);return
 }
 const [slug,i]=location.hash.slice(1).split('/');
 const x=all.find(g=>g.id===slug)||all[0];
 if(x!==g||Number(i)!==id||!$("vg").hidden)pick(x,i==null?1:Number(i)||0)
}
const lessons=JSON.parse($('vgData').textContent);
let lesson,li=0,studyBoard,selectedSq='',step,initial,trail,revealed;
lessons.forEach((v,i)=>$('vgSelect').add(new Option((i+1)+' · '+v.title,i)));
function showVG(index){
 stop();
 li=lessons[index]?index:0;lesson=lessons[li];$('vgSelect').value=li;
 $('vg').hidden=false;$('studio').hidden=$('progress').hidden=true;
 $('vgTab').classList.add('selected');
 for(const k of ['review','stats'])$(k).classList.remove('selected');
 markNavigation();history.replaceState(null,'','#van-geet/'+(li+1));
 initial=lesson.start.split(' ').length;trail=(lesson.start+' '+lesson.line).split(' ');
 const examples=all.filter(x=>x.white&&x.nodes[x.main[1]][0]==='Nc3');
 const exact=examples.filter(x=>x.main.slice(1,initial+1).map(i=>x.nodes[i][0]).join(' ')===lesson.start);
 const [wins,draws,losses]=metrics(examples);
 $('vgScore').textContent=examples.length+' partite · Vittorie '+wins+' · Patte '+draws+' · Sconfitte '+losses;
 $('vgGames').innerHTML=examples.map(x=>{
  const same=exact.includes(x);
  return '<button class="entry" data-game="'+x.id+'" data-pos="'+(same?x.main[initial]:x.main[2]||1)+'"><span class="row"><b>'+esc(enemy(x))+' · '+x.local.slice(0,5)+'</b>'+tag(x)+'</span><p>'+esc(x.nodes[x.main[2]]?'1…'+san(x.nodes[x.main[2]][0])+' · ':'')+esc(x.opening)+(same?' · Questa posizione':'')+'</p></button>';
 }).join('');
 $('lessonTrack').innerHTML=lessons.map((l,i)=>'<button data-lesson="'+i+'" aria-label="'+esc((i+1)+'. '+l.title)+'" title="'+esc(l.title)+'"'+(i===li?' aria-current="step"':'')+'>'+(i+1)+'</button>').join('');
 const track=$('lessonTrack'),active=track.querySelector('[aria-current]');
 track.scrollLeft=active.offsetLeft-(track.clientWidth-active.offsetWidth)/2;
 $('vgFrom').textContent='LEZIONE '+(li+1)+' / '+lessons.length+'  ·  '+(exact.length?'DALLA TUA PARTITA':'REPERTORIO');
 $('vgTitle').textContent=lesson.title;$('vgQuestion').textContent=lesson.question;
 $('vgMore').textContent=li===lessons.length-1?'Ricomincia':'Lezione successiva →';
 revealed=false;step=initial;
 $('vgFeedback').textContent='Muovi il Bianco. Tocca un pezzo e poi la casa di arrivo.';
 drawVG();window.scrollTo(0,0)
}
function drawVG(){
 studyBoard=new Chess();selectedSq='';
 for(const m of trail.slice(0,step))studyBoard.move(m);
 paintBoard(studyBoard.history({verbose:true}).at(-1),studyBoard,'',false,$('vgBoard'));
 $('vgPoint').textContent=step===initial?'Tocca a te':step===0?'Inizio':number([trail[step-1],null,step]);
 $('vgPrev').disabled=step===0;$('vgNext').disabled=step===(revealed?trail.length:initial);
 $('vgHint').disabled=revealed;
 $('vgMoves').innerHTML=trail.slice(0,revealed?trail.length:initial).map((m,i)=>'<button data-step="'+(i+1)+'" class="'+(step===i+1?'here':'')+'">'+esc((i%2?'':(i/2+1)+'. ')+san(m))+'</button>').join('');
}
function solveVG(found){
 step=initial+1;revealed=true;
 $('vgFeedback').textContent=(found?'Esatto. ':'Soluzione · ')+number([trail[initial],null,step])+'. '+lesson.why;
 drawVG()
}
$('vgBoard').onclick=e=>{
 const sq=e.target.closest('[data-square]')?.dataset.square;
 if(!sq||revealed)return;
 if(step!==initial){step=initial;drawVG();return}
 const m=selectedSq&&studyBoard.moves({square:selectedSq,verbose:true}).find(m=>m.to===sq);
 if(m){
  if(m.san===trail[initial])return solveVG(true);
  $('vgFeedback').textContent=san(m.san)+' · '+(lesson.other?.[m.san]||'La mossa è legale. Rileggi la domanda e cerca il piano indicato.');
  selectedSq=''
 }else selectedSq=selectedSq!==sq&&studyBoard.get(sq)?.color==='w'?sq:'';
 paintBoard(studyBoard.history({verbose:true}).at(-1),studyBoard,selectedSq,false,$('vgBoard'));
};
$('lessonTrack').onclick=e=>{
 const b=e.target.closest('[data-lesson]');if(!b)return;
 showVG(+b.dataset.lesson);
 if(!e.detail)$('lessonTrack').querySelector('[aria-current]').focus({preventScroll:true});
};
$('vgTab').onclick=()=>showVG(li);
$('vgSelect').onchange=()=>showVG(Number($('vgSelect').value));
$('vgReset').onclick=()=>showVG(li);
$('vgMore').onclick=()=>showVG((li+1)%lessons.length);
$('vgHint').onclick=()=>solveVG(false);
$('vgPrev').onclick=()=>{if(step>0)step--;drawVG()};
$('vgNext').onclick=()=>{if(step<(revealed?trail.length:initial))step++;drawVG()};
$('vgMoves').onclick=e=>{if(e.target.dataset.step){step=Number(e.target.dataset.step);drawVG()}};

async function start(){
 const bytes=Uint8Array.from(atob($('data').textContent.trim()),c=>c.charCodeAt(0));
 const unpack=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 all=await new Response(unpack).json();all.forEach(compute);
 const rhythms=[...new Set(all.map(x=>x.tc))];
 for(const t of rhythms)$('rhythm').add(new Option(tc(t),t));
 if(rhythms.includes('600'))$('rhythm').value='600';
 $('period').add(new Option('Tutto il periodo',''));
 for(const m of new Set(all.map(x=>x.local.slice(3,10))))$('period').add(new Option(m,m));
 for(const k of ['period','rhythm','colour'])$(k).onchange=report;
 $('error').hidden=true;fromHash();window.onhashchange=fromHash;
}
start().catch(e=>{$('error').hidden=false;$('error').textContent='Apri il file scaricato con una versione recente di Chrome, Firefox o Safari. '+e.message;console.error(e)});
