let comparison=null;
const controls={first:'M5 5v14 M18 5l-8 7 8 7',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',last:'M19 5v14 M6 5l8 7-8 7',flip:'M3 10a9 9 0 0 1 15-5l2 2m0-5v5h-5 M21 14a9 9 0 0 1-15 5l-2-2m0 5v-5h5'};
for(const [k,path] of Object.entries(controls))$(k).innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
$('auto').replaceChildren();
function arrow(m){
 const xy=s=>{
  const i='abcdefgh'.indexOf(s[0]),j=8-Number(s[1]);
  return [flip?7-i:i,flip?7-j:j].map(v=>v*100+50);
 };
 const [x,y]=xy(m.from),[x2,y2]=xy(m.to);
 const angle=Math.atan2(y2-y,x2-x)*180/Math.PI;
 const len=Math.hypot(y2-y,x2-x)-11;
 $('stage').insertAdjacentHTML('beforeend','<svg class="arrow" viewBox="0 0 800 800" aria-hidden="true"><g transform="translate('+x+' '+y+') rotate('+angle+')"><path fill="#f3a422" fill-opacity=".85" d="M0 -10 H'+(len-41)+' V-26 L'+len+' 0 l-41 26 V10 H0Z"/></g></svg>');
}
const grades={best:['★','Migliore'],good:['✓','Buona'],forced:['→','Forzata'],inexact:['?!','Imprecisione'],error:['?','Errore'],blunder:['??','Errore grave'],miss:['M','Matto in 1 mancato']};
const roles=['Migliore','Più complessa','Più insidiosa','Prova matematica'];
function badge(grade){
 const [sign,title]=grades[grade];
 return '<i class="badge '+grade+'" title="'+title+'" aria-label="'+title+'">'+sign+'</i>'
}
function gauge(ev){
 const gauge=$('gauge');
 gauge.classList.toggle('reversed',flip);
 gauge.style.visibility=ev==null?'hidden':'visible';
 gauge.firstElementChild.style.height=(ev==null?50:50+50*Math.tanh(val(ev)/420))+'%';
 gauge.setAttribute('aria-label','Valutazione per il Bianco '+fmt(ev));
}
function coach(n,outside,last){
 const wrap=$('coach');
 $('stage').querySelector('.arrow')?.remove();
 $('board').inert=false;
 gauge(outside?null:n[4]);
 $('label').className='';
 wrap.replaceChildren();
 if(!id||outside)return;
 const r=g.coach[n[2]-1],best=r.options[0],player=n[2]%2?'Bianco':'Nero';
 $('board').querySelector('[data-square="'+last.to+'"]').insertAdjacentHTML('beforeend',badge(r.grade));
 const top=best[1][0],reply=g.coach[n[2]]?.options[0][1][0];
 $('label').innerHTML=badge(r.grade)+esc(number(n))+' <span>'+grades[r.grade][1]+'</span>';
 $('label').className=r.grade;
 const notes=n[3]&&n[3].length>28?n[3]:[n[3],r.played].filter(Boolean).join(' ');
 let advice='';
 if(n[2]===1&&n[0]==='Nc3')advice='Se il Nero spinge …d5, valuta e4 e calcola …d4 contro il cavallo.';
 else if(r.grade==='miss')advice='Con '+san(top)+' la partita finiva qui.';
 else if(reply?.endsWith('#')&&!notes.includes(san(reply).slice(0,-1)))advice='Ora '+san(reply)+' chiude subito.';
 else if(reply&&!n[3]&&['error','blunder','inexact'].includes(r.grade))advice='Calcola '+san(reply)+' come risposta. Confronta la giocata con '+san(top)+'.';
 else if(reply&&!n[3])advice='Risposta del motore per '+(player==='Bianco'?'il Nero':'il Bianco')+' · '+san(reply)+'.';
 $('comment').textContent=notes+(advice?' '+advice:'');
 const proof=r.proof[0];
 const cards=[
  [0,fmt(best[0])],
  [r.hard?.[0],r.hard?'Tattica':'Nessuna netta'],
  [r.trap?.[0],r.trap?'Difesa precisa':'Nessuna netta'],
  [proof?0:null,({mate:'Matto in 1',two:'Matto in 2',only:'Unica legale',draw:'Stallo'})[proof]||'Non dimostrata']
 ];
 wrap.innerHTML='<div class="compareTitle"><span>Confronta · '+player+'</span><button data-criteria>Come funziona?</button></div><div class="candidates">'+cards.map(([idx,tag],i)=>{
  const move=r.options[idx]?.[1][0];
  return '<button class="role r'+i+'" data-role="'+i+'" '+(move?'':'disabled')+'><small>'+roles[i]+'</small><div>'+(move?'<b>'+esc(san(move))+'</b>':'')+'<span>'+esc(tag)+'</span></div></button>'
 }).join('')+'</div>';
}
function chooseRole(role,index,answer){
 stop();
 const defense=answer??0;
 const r=g.coach[nodes[id][2]-1];
 const ix=index??(role===1?r.hard[0]:role===2?r.trap[0]:0);
 const [ev,line,depth,note,count]=r.options[ix];
 let pv=line,reason=note,links='',score=ev;
 const link=(i,t)=>'<button data-answer="'+i+'" class="'+(defense===i?'here':'')+'">'+esc(t)+'</button>';
 if(role===0){
  reason+=' Stockfish 19 · profondità '+depth+'.';
  links=r.options.map(([v,m],j)=>'<button data-index="'+j+'" class="'+(j===ix?'here':'')+'">'+esc(san(m[0])+' '+fmt(v))+'</button>').join('');
 }else if(role===1){
  reason+=' Mosse tattiche nella linea · '+count+'. Risposte entro mezzo pedone dalla prima · '+r.hard[1]+'.';
 }else if(role===2){
  const [,a,b]=r.trap;
  reason='Dopo '+san(line[0])+', '+san(a[1][0])+' è la prima difesa. Con '+san(b[1][0])+' la stima per il Bianco passa da '+fmt(a[0])+' a '+fmt(b[0])+'. Prova entrambe le risposte.';
  links=link(0,'Difesa · '+san(a[1][0]))+link(1,'Seconda · '+san(b[1][0]));
  const branch=defense?b:a;
  pv=[line[0],...branch[1]];
  score=branch[0];
 }else{
  const [type,answers]=r.proof;
  reason=({mate:'Scacco matto verificato. Il re non ha fughe e nessuna mossa può eliminare lo scacco.',only:'È l’unica mossa legale. Questo vincolo da solo non garantisce di vincere.',draw:'È l’unica mossa legale e porta allo stallo.',two:'Matto in due verificato. Per ogni risposta legale trovi qui una conclusione immediata.'})[type];
  if(answers.length){
   pv=[line[0],...answers[defense]];
   links=answers.map(([m,win],j)=>link(j,san(m)+' '+san(win))).join('');
  }else pv=line.slice(0,1);
 }
 comparison={role,ix,pv,score,reason,links};
 $('branches').replaceChildren();
 $('board').inert=true;
 $('back').hidden=false;
 stepLine(answer==null?1:2);
}
function stepLine(pos,keep=false){
 const c=comparison,ply=nodes[id][2];
 const at=c.at=Math.min(c.pv.length,Math.max(0,pos));
 if(!keep||at===c.pv.length)stop();
 engine=new Chess();
 for(const k of historyOf(nodes[id][1]))engine.move(nodes[k][0]);
 let last;
 for(const m of c.pv.slice(0,at))last=engine.move(m);
 selection='';draw(last);
 $('stage').querySelector('.arrow')?.remove();
 if(at<c.pv.length){
  const next=engine.move(c.pv[at]);engine.undo();arrow(next);
 }
 showPlayer('top',flip);showPlayer('bottom',!flip);
 $('first').disabled=$('prev').disabled=!at;
 $('last').disabled=$('auto').disabled=$('next').disabled=at===c.pv.length;
 $('position').textContent='Confronto · '+at+' / '+c.pv.length;
 $('value').textContent='Linea · '+fmt(c.score);
 gauge(null);
 $('label').className='preview';
 $('label').textContent=roles[c.role]+' · '+number([c.pv[0],null,ply]);
 $('comment').textContent=c.reason;
 $('coach').innerHTML='<div class="pv">'+c.links+'</div><div class="pv steps"><button data-ply="0" class="'+(at?'':'here')+'">Prima</button>'+c.pv.map((m,i)=>'<button data-ply="'+(i+1)+'" class="'+(i+1===at?'here':'')+'">'+esc(number([m,null,ply+i]))+'</button>').join('')+'</div><button data-go="'+id+'" class="return">← Torna a '+esc(number(nodes[id]))+'</button>';
}
$('info').onclick=()=>$('criteria').showModal();
$('coach').onclick=e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 const d=b.dataset;
 if('criteria' in d)return $('criteria').showModal();
 if('role' in d)chooseRole(+d.role);
 if('index' in d)chooseRole(0,+d.index);
 if('answer' in d)chooseRole(comparison.role,comparison.ix,+d.answer);
 if('ply' in d)stepLine(+d.ply);
 if(comparison&&$('board').getBoundingClientRect().top<0)$('play').scrollIntoView();
};
