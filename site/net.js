// Head to head over the page's live room. Whoever has the ball runs the play on their own device,
// so throws and cuts feel instant; the other player steers the defence and sees the play streamed.
// Both sides always see themselves as their own team, so the two copies of the game mirror each other.
let MP=null,ROOM=null,lob={on:0};
const nick=t=>String(t||'').replace(/[^A-Za-z0-9 ]/g,'').trim().slice(0,12);
const roomUp=(async()=>{try{ROOM=await window.claude?.use?.('room')||null}catch(e){ROOM=null}return ROOM})();
const PHS=['pre','pass','hand','air','run','ret','loose','kick','dead'],q1_=v=>Math.round(v*20)/20;
const ix=p=>p?S.all.indexOf(p):-1;

// ---- the screen where two people find each other ----
function lobby(){if(window.WEBSITE)return webLobby();
 lob={on:1,ask:null};const old=nick(save.nick);
 sheet(`<h2>Play a friend</h2><p id="lbs">Connecting</p><label class="fld">Your name<input id="nk" maxlength="12" autocomplete="off" value="${old}" placeholder="Coach"></label><div id="lbl"></div><p class="sm">Your friend opens this same game while signed in to Claude, then taps Play a friend. To let them in, invite them with Share first.</p><claude-share></claude-share><button class="btn b" id="bk">Back</button>`);$('sheet').className='hub';
 $('nk').oninput=()=>{save.nick=nick($('nk').value);store();hello()};$('bk').onclick=()=>{lobbyOff();title()};
 roomUp.then(r=>{if(!lob.on)return;if(!r){$('lbs').textContent='Live play is not available in this view. Open the game from its own page while signed in to Claude.';return}
  hello();lob.un=r.onPeers(drawLobby,()=>{if(lob.on)$('lbs').textContent='The live connection closed. Reload the page to try again.'});lob.tm=setInterval(drawLobby,1500);drawLobby()})}
function hello(x={}){if(ROOM)ROOM.presence({nm:nick(save.nick)||'Coach',st:MP?1:lob.on?0:2,tm:HT,ch:null,ac:null,...x}).catch(()=>{})}
function lobbyOff(){lob.on=0;if(lob.un)lob.un();clearInterval(lob.tm);hello({st:2})}
function drawLobby(){
 if(!lob.on||!ROOM||!$('lbl'))return;const P=ROOM.peers(),me=P.find(p=>p.sameTab),O=P.filter(p=>!p.sameTab&&p.kind=='viewer'&&p.presence&&p.presence.st===0);
 if(!me){$('lbs').textContent='Connecting';return}
 for(const p of O){const a=p.presence.ac;if(lob.ask&&Array.isArray(a)&&a[0]==me.peer&&a[1]==lob.ask[1]&&p.peer==lob.ask[0])return startMP(p,lob.ask[1],1)}
 $('lbs').textContent=O.length?'Ready to play:':'You are the only one here right now. This list updates by itself.';
 const L=$('lbl'),key=JSON.stringify([O.map(p=>[p.peer,p.presence.nm,p.presence.ch]),lob.ask]);if(L.dataset.k==key)return;L.dataset.k=key;L.replaceChildren();
 for(const p of O){const c=p.presence.ch,inc=Array.isArray(c)&&c[0]==me.peer&&/^[a-z0-9]{6,12}$/.test(c[1]),b=document.createElement('button'),n=document.createElement('b');b.className='up'+(inc?' hot':'');n.textContent=nick(p.presence.nm)||'Coach';b.append(n,inc?'wants to play you. Tap to accept':lob.ask&&lob.ask[0]==p.peer?'Challenge sent, waiting':'Tap to challenge');
  b.onclick=()=>{audio();if(inc){hello({ac:[p.peer,c[1]]});startMP(p,c[1],0)}else{lob.ask=[p.peer,Math.random().toString(36).slice(2,10).padEnd(8,'0')];hello({ch:lob.ask});drawLobby()}};L.append(b)}}

// ---- on the website two phones meet with a five character code ----
// Behaves like the room above: each side publishes its state, the other reads the latest one.
const CODE_='BCDFGHJKMNPQRTVWXZ23456789',code_=t=>String(t||'').toUpperCase().split('').filter(c=>CODE_.includes(c)).join('').slice(0,5);
function wsRoom(code,how,cb){
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join(''),me={},L=new Set();let ws=null,them=null,open=0,dead=0,tm=0,last='',at=0,t0=0;
 const say=()=>{for(const f of L)f[0]()},end=w=>{if(dead)return;dead=1;document.removeEventListener('visibilitychange',vis);clearInterval(hb);clearTimeout(tm);for(const f of L)f[1]&&f[1](w);cb(w)};
 const push=force=>{tm=0;if(dead||!ws||ws.readyState!=1)return;const s=JSON.stringify(me),n=performance.now();if(!force&&s==last&&n-at<900)return;ws.send(s);last=s;at=n};
 const link=h=>{const w=ws=new WebSocket(`${location.protocol=='https:'?'wss':'ws'}://${location.host}/room/${code}?t=${id}&h=${h}`);
  w.onopen=()=>{if(w!=ws)return;t0=0;push(1);if(!open){open=1;setTimeout(()=>{if(!dead&&w==ws&&w.readyState==1)cb('open')},0)}};
  w.onmessage=e=>{if(w!=ws)return;if(e.data=='hi')return push(1);if(e.data=='by'){them=null;return say()}let d;try{d=JSON.parse(e.data)}catch(x){return}if(!d||typeof d!='object')return;them={peer:'them',sameTab:false,kind:'viewer',presence:d,updatedAt:performance.now()};say()};
  w.onclose=e=>{if(w!=ws||dead)return;if(e.code==4003||e.code==4004)return end(e.code==4003?'full':'nobody');const n=performance.now();if(!t0)t0=n;if(n-t0>(open?22000:6000))return end('lost');setTimeout(()=>{if(!dead)link(open?'back':h)},open?700:1500)}};
 const hb=setInterval(()=>push(),1000);
 // phones cut the line while another app is open, so dial again on the way back
 let hid=0;const vis=()=>{if(document.hidden)hid=Date.now();else if(hid&&!dead&&open&&Date.now()-hid>2500){hid=0;t0=0;const o=ws;link('back');try{o.close()}catch(e){}}};document.addEventListener('visibilitychange',vis);link(how);
 const R={code,presence:async x=>{for(const k in x)x[k]===null?delete me[k]:me[k]=x[k];if(!tm)tm=setTimeout(push,Math.max(0,50-(performance.now()-at)))},
  peers:()=>[{peer:'me',sameTab:true,kind:'viewer',presence:me,updatedAt:performance.now()},...(them?[them]:[])],
  onPeers:(f,g)=>{const q=[f,g];L.add(q);return()=>L.delete(q)},join:async()=>R,leave:async()=>{if(dead)return;dead=1;document.removeEventListener('visibilitychange',vis);clearInterval(hb);clearTimeout(tm);if(ROOM==R)ROOM=null;try{ws.close(4000)}catch(e){}}};
 return R}
function webLobby(code='',msg=''){
 if(ROOM){ROOM.leave();ROOM=null}lob={on:1,ask:null};
 sheet(`<h2>Play a friend</h2><p id="lbs" role="status">${msg||(code?'Your friend is waiting. Put in your name and tap Join.':'Make a game and send your friend the invite. No account needed.')}</p><label class="fld">Your name<input id="nk" maxlength="12" autocomplete="off" value="${nick(save.nick)}" placeholder="Coach"></label>${code?'':'<button class="btn gold" id="mk_">Make a game</button><h3>Got a code?</h3>'}<div class="cdj"><input id="cj" maxlength="5" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Game code" placeholder="Code" value="${code_(code)}"><button class="btn ${code?'gold':'b'}" id="jn">Join</button></div><button class="btn b" id="bk">Back</button>`);$('sheet').className='hub';
 const nm=()=>{save.nick=nick($('nk').value);store()},off=()=>{$('jn').disabled=code_($('cj').value).length<5};off();$('nk').oninput=nm;$('cj').oninput=()=>{const v=code_($('cj').value);if(v!=$('cj').value)$('cj').value=v;off()};$('bk').onclick=()=>{audio();lob.on=0;title()};
 if($('mk_'))$('mk_').onclick=()=>{audio();nm();webHost(0)};$('jn').onclick=()=>{audio();nm();webJoin(code_($('cj').value),code?Date.now()+120000:0)}}
const LOST={full:'Two players are already in that game. Ask your friend for a new code.',nobody:'Nobody is waiting with that code. Check it, or ask your friend for a new one.',lost:'Could not connect. Check your internet and try again.'};
function webWait(R,first){lob.un=R.onPeers(()=>{if(!lob.on||ROOM!=R)return;const p=R.peers()[1];if(p&&'nm'in p.presence)startMP(p,R.code.toLowerCase(),first)})}
function webHost(k){const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),b=>CODE_[b%26]).join('');sheet('<h2>Making your game</h2><p>One moment.</p>');$('sheet').className='hub';
 const R=ROOM=wsRoom(code,'new',w=>{if(ROOM!=R||!lob.on)return;if(w=='full'&&k<4){ROOM=null;return webHost(k+1)}if(w!='open'){ROOM=null;return webLobby('',LOST[w])}
  const url=location.origin+'/?join='+code;sheet(`<h2>Invite your friend</h2><p>Send the invite, or tell them this code. They open nohuddlefootball.com and tap Play a friend.</p><div class="cdb" aria-label="Game code ${code.split('').join(' ')}">${code}</div><button class="btn gold" id="iv">Send invite</button><p id="lbs" role="status" class="wt">Waiting for your friend. The game starts by itself. Keep this page open.</p><button class="btn b" id="bk">Cancel</button>`);$('sheet').className='hub';$('bk').onclick=()=>{audio();webLobby()};
  $('iv').onclick=async()=>{audio();try{if(navigator.share)return await navigator.share({title:'No Huddle Football',text:'Play me in No Huddle Football',url})}catch(e){if(e.name=='AbortError')return}try{await navigator.clipboard.writeText(url);if($('iv'))$('iv').textContent='Link copied'}catch(e){if($('lbs'))$('lbs').textContent='Tell your friend the code above.'}}});
 hello();webWait(R,1)}
function webJoin(code,till,again){sheet(`<h2>Joining</h2><p>${again?'Your friend stepped away from the game page. This starts as soon as they are back.':'Finding your friend.'}</p>`+'<button class="btn b" id="bk">Cancel</button><i id="jw" hidden></i>');$('sheet').className='hub';$('bk').onclick=()=>{audio();webLobby()};
 const R=ROOM=wsRoom(code,'join',w=>{if(ROOM!=R||!lob.on||w=='open')return;ROOM=null;if(w=='nobody'&&Date.now()<till){webJoin.t=setTimeout(()=>{if(lob.on&&!ROOM&&$('jw'))webJoin(code,till,1)},2000);return}webLobby('',LOST[w])});hello();webWait(R,0)}
// opened from an invite link
function invited(){if(!window.WEBSITE)return;const c=code_(new URLSearchParams(location.search).get('join'));if(c.length!=5)return;history.replaceState(null,'','/');webLobby(c)}

async function startMP(p,id,first){
 lob.on=0;if(lob.un)lob.un();clearInterval(lob.tm);const n=nick(p.presence.nm)||'Coach',h=[...id].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);
 sheet(`<h2>Joining ${n}</h2><p>Setting up the game.</p>`);let R;
 try{R=await ROOM.join('g-'+id)}catch(e){sheet('<h2>Could not connect</h2><p>The live game would not open. Both of you go back and try again.</p><button class="btn" id="bk">Back</button>');$('bk').onclick=()=>lobby();return}
 MP={R,opp:p.peer,n,id,in:{a:0,w:0,cov:'c3',g:'',rdy:0,j:0},sa:0,sw:0,ring:[],ri:0,last:0,seen:performance.now(),tx:0,first};hello({st:1});
 home=false;newGame(6,{},{clock:300,wind:h%19-9,poss:first?0:1,ko:1,v:1,foe:[n,(LG[num(p.presence.tm,-1)|0]||LG[h%32])[1]]});G.wx=(h>>>5)%7;opened();
 R.onPeers(()=>{},()=>{if(MP&&MP.R==R)gone('The connection closed')});send(1);presnap()}
function gone(w){if(!MP||MP.over)return;MP.over=1;const n=MP.n;closeMP();home=true;show({});tip('');call('');low();$('bug').hidden=true;$('joy').hidden=true;sheet(`<h2>Game stopped</h2><p>${w}. ${n} is no longer in this game.</p><button class="btn" id="bk">Find another game</button><button class="btn b" id="hm">Home</button>`);$('bk').onclick=()=>{title();lobby()};$('hm').onclick=title}
function closeMP(){if(MP){try{MP.R.leave()}catch(e){}MP=null}hello({st:2})}

// ---- sending ----
const GK=['clock','los','first','down','pat','ko','ot','wind','fresh','fd','v','over','kx','ky','kz','kT','ksx','ksy','kl'];
function packG(){const o={sc:G.sc,p:G.poss,m:MP.msg||''};for(const k of GK)o[k]=k=='clock'?Math.round(G[k]*10)/10:G[k]||0;return o}
function pack(){
 const P=[],X=[];S.all.forEach((p,i)=>{P.push(Math.round(p.x*20),Math.round(p.y*20),Math.round(p.vx*10),Math.round(p.vy*10));const f=[p.fall,p.stun,p.catch,p.arm,p.leap,p.dive||0,p.push?1:0];if(f.some(v=>v>0))X.push([i,...f.map(v=>Math.round((v||0)*50)/50)])});
 const b=S.ball,k=S.k,r=S.res,m={ph:PHS.indexOf(S.ph),t:q1_(S.t),P,X,r:ix(S.run),u:ix(S.u),rb:S.rb,sc:S.scr,ko:S.ko,bu:q1_(S.burst||0),d:S.dir||0,bk:S.wr[1].role=='rb'?1:0,ty:S.type,g:S.gap,w:S.wrap?1:0};
 if(b)m.b=[b.x0,b.y0,b.z0,b.tx,b.ty,b.T,b.t,b.vz,b.x,b.y,b.z].map(v=>Math.round((v||0)*100)/100).concat(ix(b.w),b.type||'');
 if(S.loose)m.l=[S.loose.x,S.loose.y,S.loose.z,S.loose.vx,S.loose.vz].map(v=>Math.round(v*100)/100);
 if(k)m.k=[k.type,k.stage,q1_(k.t),k.pow,k.ang,k.on?1:0];
 if(S.ph=='dead'&&r){const{p,...q}=r;m.e={...q,p:ix(p)}}
 return m}
function send(force){if(!MP)return;const n=performance.now();if(!force&&n-MP.tx<33)return;MP.tx=n;
 if(G.poss==0||G.over)MP.R.presence({gm:{g:packG(),s:pack(),ev:MP.ring},in:null}).catch(()=>{});
 else MP.R.presence({...(MP.keep?{gm:MP.keep}:{gm:null}),in:{v:G.v,...MP.in}}).catch(()=>{})}
// what just happened, numbered, so the other side plays each sound and call once
function logEv(){if(!MP||G.poss)return;for(const e of ev){const o={...e,i:++MP.ri};if(o.p&&typeof o.p=='object')o.p=ix(o.p);for(const k in o)if(o[k]&&typeof o[k]=='object')delete o[k];else if(typeof o[k]=='number')o[k]=Math.round(o[k]*100)/100;MP.ring.push(o)}while(MP.ring.length>7)MP.ring.shift()}

// ---- receiving ----
const num=(v,d=0)=>typeof v=='number'&&isFinite(v)?v:d;
function poll(){const p=MP.R.peers().find(p=>p.peer==MP.opp);if(p&&(p.updatedAt!=MP.ua)){MP.ua=p.updatedAt;MP.seen=performance.now()}
 const idle=performance.now()-MP.seen;if(idle>30000||!p&&idle>12000){gone('They left');return null}MP.lag=idle>4000;return p?p.presence:null}
function adopt(g){ // the other side finished a play: take over their result, seen from this side
 const o={sc:[num(g.sc&&g.sc[1]),num(g.sc&&g.sc[0])],poss:g.p?0:1};for(const k of GK)o[k]=num(g[k]);o.los=clamp(o.los,1,99);Object.assign(G,o);G.two=0;MP.keep=null;MP.ring=[];MP.ri=0;MP.last=0;MP.in.rdy=0;MP.in.a=MP.in.w=MP.sa=MP.sw=0;S.run=null;S.loose=null;S.ph='pre';hud();if(G.over)finish();else presnap(nickMsg(g.m))}
const nickMsg=m=>['Safety','Turnover on downs','Overtime. Next score wins'].includes(m)?m:'';
function remoteDefense(pr){ // the ball is ours: their thumb moves one defender
 const i=pr&&pr.in;if(!i||i.v!=G.v)return;const c=CALLS[i.cov]?i.cov:'c3';MP.cov=c;MP.rdy=!!i.rdy;MP.g=i.g=='run'||i.g=='pass'?i.g:'';
 if(Array.isArray(i.j)){const x=num(i.j[0]),y=num(i.j[1]),l=Math.max(1,hyp(x,y));S.joy={x:x/l,y:y/l}}else S.joy=null;
 if(i.w>MP.sw){MP.sw=i.w;if(S.ph!='pre'&&S.ph!='dead')swap()}if(i.a>MP.sa){MP.sa=i.a;if(S.ph=='kick'){if(S.kb===undefined)S.kb=S.t}else if(S.ph!='pre'&&S.ph!='dead')action()}}
function mpTick(dt){ // true when the play is being run on the other device
 const pr=poll();if(!MP)return true;if(G.poss==0){remoteDefense(pr);const m=pr&&pr.gm;if(m&&m.g&&num(m.g.v)>G.v){adopt(m.g);return true}
  if(S.ph=='pre'&&!$('pre').hidden&&!G.pat){MP.w8=(MP.w8||0)+dt;const ok=MP.rdy||MP.w8>14;$('hike').disabled=!ok;$('hike').textContent=ok?'Hike':'Waiting for their defense';if(MP.w8>40)$('hike').click()}return false}
 const m=pr&&pr.gm;if(m&&m.g){if(num(m.g.v)>G.v){adopt(m.g);return true}if(m.g.v==G.v&&m.s)apply(m,dt)}else glide(dt);
 tip(MP.lag?'Waiting for their connection':'');return true}
function glide(dt){for(const p of S.all){p.x+=p.vx*dt;p.y+=p.vy*dt}}
function apply(m,dt){
 const s=m.s,ph=PHS[s.ph]||'pre',P=s.P;if(!Array.isArray(P)||P.length!=80)return;const fresh=m!=MP.lm;MP.lm=m;G.clock=num(m.g.clock,G.clock);
 if(ph!='pre'&&S.ph=='pre'&&!$('pre').hidden){show({dfb:1});call('');MP.in.rdy=1}
 if(!!s.bk!=(S.wr[1].role=='rb')&&!s.ko&&!s.k){lineup(s.bk?PLAYS[0]:PLAY0);snapRigs()}
 if(s.k&&!S.k){const t=s.k[0]=='punt'?'punt':'fg';kickLine(t);snapRigs();cut();show({dfb:1});call(G.pat?'Extra point':t=='fg'?'Field goal try':'They punt','')}
 if(fresh){MP.age=0;S.t=num(s.t);S.run=S.all[s.r]||null;const u=S.all[s.u];if(u)S.u=u;S.rb=s.rb;S.scr=s.sc;S.burst=num(s.bu);S.dir=num(s.d);S.type=THROWS[s.ty]?s.ty:'touch';S.gap=num(s.g,1);S.wrap=s.w?{n:1}:null;
  S.all.forEach((p,i)=>{p.nx=num(P[i*4])/20;p.ny=num(P[i*4+1])/20;p.vx=num(P[i*4+2])/10;p.vy=num(P[i*4+3])/10;p.fall=p.stun=p.catch=p.arm=p.leap=p.dive=p.push=0});
  if(Array.isArray(s.X))for(const x of s.X){const p=S.all[x[0]];if(p)[p.fall,p.stun,p.catch,p.arm,p.leap,p.dive,p.push]=x.slice(1).map(v=>num(v))}
  if(Array.isArray(s.b)){const b=s.b.map((v,i)=>i<12?num(v):v);S.ball={x0:b[0],y0:b[1],z0:b[2],tx:b[3],ty:b[4],T:b[5]||1,t:b[6],vz:b[7],x:b[8],y:b[9],z:b[10],w:S.all[b[11]],type:b[12]}}else S.ball=null;
  S.loose=Array.isArray(s.l)?{x:num(s.l[0]),y:num(s.l[1]),z:num(s.l[2]),vx:num(s.l[3]),vz:num(s.l[4]),t:1}:null;
  if(s.k&&S.k){[,S.k.stage,S.k.t,S.k.pow,S.k.ang,S.k.on]=s.k}
  if(ph=='dead'&&s.e){if(S.ph!='dead')S.dt=0;S.res={...s.e,p:S.all[s.e.p]||null}}S.ph=ph}
 else{MP.age+=dt;if(MP.age<.35){S.t+=dt;const b=S.ball;if(b&&S.ph=='air'){b.t+=dt;const k=Math.min(1,b.t/b.T);b.x=lerp(b.x0,b.tx,k);b.y=lerp(b.y0,b.ty,k);b.z=b.z0+b.vz*b.t-5.35*b.t*b.t}for(const p of S.all){p.nx+=p.vx*dt;p.ny+=p.vy*dt}}}
 if(S.ph=='dead')S.dt+=dt;
 for(const p of S.all){if(p.nx===undefined)continue;const mine=p==S.u&&S.joy&&['pass','hand','air','run'].includes(S.ph)&&!p.fall&&!p.stun;if(mine){go(p,p.x+S.joy.x*6,p.y+S.joy.y*6,p.spd*1.06,dt,28)}
  const far=hyp(p.nx-p.x,p.ny-p.y)>5,e=far?1:1-Math.exp(-(mine?3:14)*dt);if(!mine){p.x+=p.vx*dt;p.y+=p.vy*dt}p.x+=(p.nx-p.x)*e;p.y+=(p.ny-p.y)*e}
 if(Array.isArray(m.ev))for(const e of m.ev)if(num(e.i)>MP.last){MP.last=e.i;if(typeof e.e=='string'){const o={...e};if('p'in o)o.p=S.all[o.p]||null;ev.push(o)}}
}
function mpFinish(){const w=G.sc[0]>G.sc[1],n=MP.n;MP.over=1;send(1);const m=MP;setTimeout(()=>{try{m.R.leave()}catch(e){}},2500);MP=null;hello({st:2});home=true;save.vs=save.vs||[0,0];save.vs[w?0:1]++;store();
 sheet(`<h2>${w?'You beat '+n:n+' wins'}</h2><p>Final score <b>${Math.max(...G.sc)} to ${Math.min(...G.sc)}</b>. You are ${save.vs[0]} and ${save.vs[1]} against friends.</p><button class="btn" id="bk">Play again</button><button class="btn b" id="hm">Home</button>`);$('bk').onclick=()=>{title();lobby()};$('hm').onclick=title}
