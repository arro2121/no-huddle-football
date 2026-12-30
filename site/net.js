// Head to head over the page's live room. Whoever has the ball runs the play on their own device,
// so throws and cuts feel instant; the other player steers the defence and sees the play streamed.
// Both sides always see themselves as their own team, so the two copies of the game mirror each other.
let MP=null,ROOM=null,lob={on:0};
const nick=t=>String(t||'').replace(/[^A-Za-z0-9 ]/g,'').trim().slice(0,12);
const roomUp=(async()=>{try{ROOM=await window.claude?.use?.('room')||null}catch(e){ROOM=null}return ROOM})();
const PHS=['pre','pass','hand','air','run','ret','loose','kick','dead'],q1_=v=>Math.round(v*20)/20,q4_=v=>Math.round(v*4)/4,q2_=v=>Math.round(v*2)/2,qk_=v=>Math.round(v*1000)/1000;
const ix=p=>p?S.all.indexOf(p):-1;

// ---- the screen where two people find each other ----
function lobby(){if(window.WEBSITE)return webLobby();
 lob={on:1,ask:null};const old=nick(save.nick);
 sheet(`<h2>Play a friend</h2><p id="lbs">Connecting</p><label class="fld">Your name<input id="nk" maxlength="12" autocomplete="off" value="${old}" placeholder="Coach"></label><div id="lbl"></div><p class="sm">Your friend opens this same game while signed in to Claude, then taps Play a friend. To let them in, invite them with Share first.</p><claude-share></claude-share><button class="btn b" id="bk">Back</button>`);$('sheet').className='hub';
 $('nk').oninput=()=>{save.nick=nick($('nk').value);store();hello()};$('bk').onclick=()=>{lobbyOff();title()};
 roomUp.then(r=>{if(!lob.on)return;if(!r){$('lbs').textContent='Live play is not available in this view. Open the game from its own page while signed in to Claude.';return}
  hello();lob.un=r.onPeers(drawLobby,()=>{if(lob.on)$('lbs').textContent='The live connection closed. Reload the page to try again.'});lob.tm=setInterval(drawLobby,1500);drawLobby()})}
function hello(x={}){if(ROOM&&!(SU&&SU.on))ROOM.presence({nm:nick(save.nick)||'Coach',st:MP?1:lob.on?0:2,tm:HT,ch:null,ac:null,...x}).catch(()=>{})}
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
// Two lines run side by side. The server line always works. The direct line goes straight from phone to phone and drops
// late updates instead of queueing them, so it is used for play whenever the two networks allow it.
// Every message is the sender's whole state with a number on it, so the newest one wins whichever line it came by.
function wsRoom(code,how,cb,far){
 const id=far?far.t:Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join(''),me={},L=new Set();let ws=null,them=null,open=0,dead=0,tm=0,last='',at=0,t0=0;
 let pc=null,dc=null,gen=0,tries=0,seq=0,rn=-1,ri='',rt=0,rat=0,rtt=0,wsS='',wsAt=0,key='',cut=0,cq=[];
 const now_=()=>performance.now(),direct=()=>!!dc&&dc.readyState=='open',say=()=>{for(const f of L)f[0]()},bye=()=>{if(pc){const p=pc;pc=dc=null;try{p.close()}catch(e){}}};
 const end=w=>{if(dead)return;dead=1;document.removeEventListener('visibilitychange',vis);clearInterval(hb);clearTimeout(tm);bye();for(const f of L)f[1]&&f[1](w);cb(w)};
 const up_=()=>ws&&ws.readyState==1;
 const push=force=>{tm=0;if(dead||!up_()&&!direct())return;const s=JSON.stringify(me),n=now_(),same=s==last;if(!force&&same&&n-at<900&&s==wsS)return;
  const k=(me.gm&&me.gm.g?me.gm.g.v:'')+JSON.stringify([me.su,me.rx]),m=`{"n":${++seq},"i":"${id.slice(0,6)}","t":${Math.round(n)},"e":[${Math.round(rt)},${rat?Math.round(n-rat):-1}],"d":${s}}`,d=direct();
  if(d&&(!same||force||n-at>=900)&&dc.bufferedAmount<9000)try{dc.send(m)}catch(e){}
  if(up_()&&(force||!d||k!=key||s!=wsS&&n-wsAt>240)&&(force||ws.bufferedAmount<3000)){ws.send(m);wsS=s;wsAt=n;key=k}last=s;at=n};
 const got=t=>{let m;try{m=JSON.parse(t)}catch(x){return}if(!m||typeof m!='object')return;if(m.$e)return far&&far.end(m.$e);if(m.$)return far?0:signal(m.$);if(typeof m.n!='number'||!m.d||typeof m.d!='object')return;if(m.i!==ri){ri=m.i;rn=-1}if(m.n<=rn)return;rn=m.n;const n=now_();rt=num(m.t);rat=n;
  if(Array.isArray(m.e)&&m.e[1]>=0){const r=n-num(m.e[0])-num(m.e[1]);if(r>=0&&r<3000)rtt=rtt?rtt+(r-rtt)*(r<rtt?.2:.06):r}them={peer:'them',sameTab:false,kind:'viewer',presence:m.d,updatedAt:n};say()};
 const sig=o=>{if(up_())ws.send(JSON.stringify({$:o}))};
 // setting up the direct line; the person who made the game calls, the other answers
 const line=g=>{bye();if(typeof RTCPeerConnection!='function')return null;gen=g;cq=[];const p=pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]}),c=dc=p.createDataChannel('play',{negotiated:true,id:1,ordered:false,maxRetransmits:0});
  c.onmessage=e=>{if(p==pc&&typeof e.data=='string')got(e.data)};c.onopen=()=>{if(p==pc){tries=0;push(1)}};c.onclose=()=>{if(p!=pc)return;pc=dc=null;if(cut){them=null;say()}else again()};
  p.onicecandidate=e=>{if(p==pc&&e.candidate)sig({g,c:e.candidate.toJSON()})};p.onconnectionstatechange=()=>{if(p==pc&&p.connectionState=='failed'){bye();if(cut){them=null;say()}else again()}};return p};
 const call_=async()=>{if(how!='new'||dead||direct()||++tries>4)return;try{const p=line(Date.now());if(!p)return;await p.setLocalDescription(await p.createOffer());if(p==pc)sig({g:gen,o:p.localDescription.sdp})}catch(e){bye()}};
 const again=()=>setTimeout(()=>{if(!dead&&!cut&&them)call_()},1500*(tries+1));
 const signal=async s=>{try{if(typeof s.o=='string'){const p=line(num(s.g));if(!p)return;await p.setRemoteDescription({type:'offer',sdp:s.o});await p.setLocalDescription(await p.createAnswer());if(p==pc){sig({g:gen,a:p.localDescription.sdp});for(const c of cq.splice(0))await p.addIceCandidate(c)}}
   else if(s.g!==gen||!pc)return;else if(typeof s.a=='string'){const p=pc;await p.setRemoteDescription({type:'answer',sdp:s.a});for(const c of cq.splice(0))await p.addIceCandidate(c)}
   else if(s.c){if(pc.remoteDescription)await pc.addIceCandidate(s.c);else cq.push(s.c)}}catch(e){}};
 const link=h=>{const w=ws=new WebSocket(`${wsBase()}/${far?'match':'room'}/${code}?t=${id}&h=${h}`);
  w.onopen=()=>{if(w!=ws)return;t0=0;push(1);if(!open){open=1;setTimeout(()=>{if(!dead&&w==ws&&w.readyState==1)cb('open')},0)}};
  w.onmessage=e=>{if(w!=ws)return;if(e.data=='hi'){cut=0;push(1);tries=0;call_();return}if(e.data=='by'){cut=1;if(!direct()){them=null;say()}return}got(e.data)};
  w.onclose=e=>{if(w!=ws||dead)return;if(e.code==4003||e.code==4004)return end(e.code==4003?'full':'nobody');const n=now_();if(!t0)t0=n;if(n-t0>(open?22000:6000)&&!direct())return end('lost');setTimeout(()=>{if(!dead)link(open?'back':h)},open?700:1500)}};
 const hb=setInterval(()=>{push();if(cut&&them&&now_()-rat>2500){bye();them=null;say()}},250);
 // phones cut the line while another app is open, so dial again on the way back
 let hid=0;const vis=()=>{if(document.hidden)hid=Date.now();else if(hid&&!dead&&open&&Date.now()-hid>2500){hid=0;t0=0;const o=ws;link('back');try{o.close()}catch(e){}}};document.addEventListener('visibilitychange',vis);link(how);
 const R={code,raw:o=>{if(up_())ws.send(JSON.stringify(o))},net:()=>({ms:rtt/2,direct:direct()}),presence:async(x,fast)=>{for(const k in x)x[k]===null?delete me[k]:me[k]=x[k];const w=(direct()||fast?12:26)-(now_()-at);if(w<=0){clearTimeout(tm);push()}else if(!tm)tm=setTimeout(push,w)},
  peers:()=>[{peer:'me',sameTab:true,kind:'viewer',presence:me,updatedAt:now_()},...(them?[them]:[])],
  onPeers:(f,g)=>{const q=[f,g];L.add(q);return()=>L.delete(q)},join:async()=>R,leave:async()=>{if(dead)return;dead=1;document.removeEventListener('visibilitychange',vis);clearInterval(hb);clearTimeout(tm);if(ROOM==R)ROOM=null;bye();try{ws.close(4000)}catch(e){}}};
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
  const url=webBase()+'/?join='+code;sheet(`<h2>Invite your friend</h2><p>Send the invite, or tell them this code. They open nohuddlefootball.com and tap Play a friend.</p><div class="cdb" aria-label="Game code ${code.split('').join(' ')}">${code}</div><button class="btn gold" id="iv">Send invite</button><p id="lbs" role="status" class="wt">Waiting for your friend. The game starts by itself. Keep this page open.</p><button class="btn b" id="bk">Cancel</button>`);$('sheet').className='hub';$('bk').onclick=()=>{audio();webLobby()};
  $('iv').onclick=async()=>{audio();if(isApp&&await natShare({title:'No Huddle Football',text:'Play me in No Huddle Football',url}))return;try{if(navigator.share)return await navigator.share({title:'No Huddle Football',text:'Play me in No Huddle Football',url})}catch(e){if(e.name=='AbortError')return}try{await navigator.clipboard.writeText(url);if($('iv'))$('iv').textContent='Link copied'}catch(e){if($('lbs'))$('lbs').textContent='Tell your friend the code above.'}}});
 hello();webWait(R,1)}
function webJoin(code,till,again){sheet(`<h2>Joining</h2><p>${again?'Your friend stepped away from the game page. This starts as soon as they are back.':'Finding your friend.'}</p>`+'<button class="btn b" id="bk">Cancel</button><i id="jw" hidden></i>');$('sheet').className='hub';$('bk').onclick=()=>{audio();webLobby()};
 const R=ROOM=wsRoom(code,'join',w=>{if(ROOM!=R||!lob.on||w=='open')return;ROOM=null;if(w=='nobody'&&Date.now()<till){webJoin.t=setTimeout(()=>{if(lob.on&&!ROOM&&$('jw'))webJoin(code,till,1)},2000);return}webLobby('',LOST[w])});hello();webWait(R,0)}
// ---- online draft: ranked games against whoever else is waiting ----
let OL=null;const TIERS=[[1350,'Legend','#ffd21a'],[1200,'All Star','#c9a3ff'],[1100,'Pro','#6fc3ff'],[1000,'Starter','#7fe0a0'],[0,'Rookie','#cbd3e0']],tier=r=>TIERS.find(t=>r>=t[0]);
const olKey=()=>{if(!/^[a-f0-9]{32}$/.test(save.ok||'')){save.ok=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');store()}return save.ok};
// the server keeps a spare copy of this phone's code, in case the browser cleared ours
const olMine=(m,b)=>window.WEBSITE&&!isApp?fetch('/me',{method:m,body:b,headers:{'X-Game':'1'},cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null):Promise.resolve(null);
async function olDial(){if(!OL)return;const O=OL;if(window.WEBSITE&&!isApp&&!/^[a-f0-9]{32}$/.test(save.ok||'')){const d=await Promise.race([olMine('GET'),new Promise(r=>setTimeout(r,4000))]);if(d&&/^[a-f0-9]{32}$/.test(d.k||'')&&!/^[a-f0-9]{32}$/.test(save.ok||'')){save.ok=d.k;store()}if(OL!=O)return}
 const o=OL,w=o.ws=new WebSocket(`${wsBase()}/online`);
 w.onopen=()=>{if(OL!=o||w!=o.ws)return;o.up=1;o.bad=0;w.send(JSON.stringify({k:olKey()}));if(o.find)w.send(JSON.stringify({a:'find',m:olMd()}));olDraw()};
 w.onmessage=e=>{if(OL!=o||w!=o.ws)return;let m;try{m=JSON.parse(e.data)}catch(x){return}if(olM(m))return;if(m.me){o.me=m.me;if(!o.kept){o.kept=1;olMine('POST',olKey());try{navigator.storage.persist().catch(()=>{})}catch(x){}}plSend();if(m.bk)botAck(m);botSend()}if(typeof m.on=='number')o.on=m.on;if(typeof m.w=='number'){o.w=m.w;olBan()}if(m.ra||m.rn)olAgain(m);if(Array.isArray(m.top))o.top=m.top;if(m.m)return olMatch(m.m);olDraw()};
 w.onclose=()=>{if(OL!=o||w!=o.ws)return;o.up=0;o.bad=(o.bad||0)+1;olDraw();o.rt=setTimeout(olDial,Math.min(8000,1200*o.bad))}}
const olSay=(a,x)=>{if(OL&&OL.up&&OL.ws.readyState==1)OL.ws.send(JSON.stringify({a,...x}))},olMd=()=>save.om=='draft'?'draft':'quick',MDN={quick:'Quick match',draft:'Draft match'};
// how far to the next tier, the rating bar and the games you just played
const upNext=r=>TIERS.filter(t=>t[0]>r).pop(),rbar=(r,n)=>{const t=tier(r),u=upNext(r),a=t[0]||800;return`<div class="rb"><u><i style="background:${t[2]};transform:scaleX(${u?clamp((r-a)/(u[0]-a),.02,1).toFixed(3):1})"></i></u><small>${u?`${u[0]-r} to <b style="color:${u[2]}">${u[1]}</b>`:'Top tier'}</small></div>`};
function olPast(x){save.oh=[x,...(Array.isArray(save.oh)?save.oh:[])].slice(0,8);store()}
const pastUI=()=>{const L=(Array.isArray(save.oh)?save.oh:[]).filter(x=>x&&Array.isArray(x.s)).slice(0,5);return L.length?`<h3>Your last games</h3><ol class="olh">${L.map(x=>{const a=num(x.s[0]),b=num(x.s[1]),d=num(x.d);return`<li><i class="${a>b?'w':a<b?'l':''}">${a>b?'W':a<b?'L':'T'}</i><b>${cuTx(x.n,20)}</b><span>${a} to ${b}</span><em class="${d<0?'dn_':'up_'}">${d>0?'+'+d:d||''}</em></li>`}).join('')}</ol>`:''};
// while you play a bot: a real person just started looking
function olBan(){const b=$('olb_'),v=!!(OL&&OL.up&&OL.w>0&&!OL.find&&!home&&SU&&SU.cpu&&SU.play&&MODE=='vd');if(!b||b.hidden==!v)return;b.hidden=!v;b.dataset.s='';if(v){b.innerHTML='<b>A real player is waiting</b><small>Tap to leave this bot and play</small>';buzz(30)}}
$('olb_').onclick=()=>{if(!OL||!SU||!SU.cpu)return;audio();$('olb_').hidden=true;home=true;const md=SU.on.md;vdLeave();save.om=md=='draft'?'draft':'quick';olFind()};
// ranked rematch: both of you have to ask within a minute
function olAgain(m){const on=SU&&SU.on,x=$('olrs');if(!on||on.id!=(m.ra||m.rn)||!x)return;if(m.rn){on.ag=0;x.textContent=SU.n+' has left.';$('olrm').disabled=true}else{x.textContent=SU.n+' wants a rematch.';$('olrm').classList.add('gold');$('olrm').classList.remove('b')}}
function olStop(){if(!OL)return;const o=OL;OL=null;clearTimeout(o.rt);clearInterval(o.iv);try{o.ws.close(1000)}catch(e){}}
function online(find){if(OL)OL.cs=0;if(!OL){OL={up:0,on:0,me:null,top:[],find:0,key:''};olDial();OL.iv=setInterval(olDraw,1000)}else{olSay('stop');olSay('top')}OL.show=1;OL.key='';home=true;if(find)olFind();else olDraw()}
function olFind(){OL.note='';OL.find=OL.find||performance.now();olSay('find',{m:olMd()});OL.key='';olDraw()}
const badge=c=>{const t=c.w+c.l||c.pl?tier(c.r):[0,'Unranked','#cbd3e0'];return`<b style="color:${t[2]}">${t[1]}</b>`},rcd=c=>`${c.w} ${c.w==1?'win':'wins'}, ${c.l} ${c.l==1?'loss':'losses'}`;
function olDraw(){const o=OL;if(o&&o.cs&&home)return cupDraw();if(!o||!o.show||!home)return;const s=o.find?Math.floor((performance.now()-o.find)/1000):0,tx=$('olt');if(tx&&o.find)tx.textContent=mmss(s);if(o.find&&o.me&&s>=(o.on>1?25:6))return cpuDraft();
 const key=JSON.stringify([msGet(),o.cup&&o.cup.st,save.bk&&save.bk.n,o.up,o.bad>2,o.me,o.on,o.top,!!o.find,s>2,olMd()]);if(key==o.key&&$('olx'))return;o.key=key;const y=$('sheet').scrollTop,m=o.me,n=Math.max(0,o.on-1);
 let h=`<h2>Play online</h2>${o.note?`<p role="status">${o.note}</p>`:''}`;
 if(!m)h+=`<p role="status">${o.bad>2?'Cannot reach the game server. Check your internet. Still trying.':'Connecting.'}</p>`;
 else h+=`<div class="olc"><div>${plLeft()?`<b>Placement</b><strong>${botMe().n||0} of ${PLN}</strong><small>games played</small>`:`${badge(m)}<strong>${m.r}</strong><small>rating</small>`}</div><div><b>${m.name}</b><small>${m.w+m.l?rcd(m):plLeft()?'Three bot games set your starting rating':'No games against people yet'}</small>${m.st>1?`<small class="stk_">${ic('fire',16)}${m.st} wins in a row</small>`:''}${plLeft()?'':`<small>${m.rank?'Ranked number '+m.rank:'Play a real person to get a rank'}</small>`}</div>${plLeft()?'':rbar(m.r)}</div>`+
 (o.find?'':monRow())+(o.find?`<div class="olf" role="status"><i></i><span><b>${MDN[olMd()]}: looking for a player</b><small>${n?`${n} ${n==1?'other person':'other people'} here now`:'Nobody else is here right now'}</small></span><em id="olt">${mmss(s)}</em></div>${`<p class="ls">${n?'If nobody is free soon':'If nobody shows up'}, you play a bot at your level.</p>${s>2?'<button class="btn gold" id="olb">Play a bot now</button>':''}`}<button class="btn b" id="ols">Stop looking</button>`:`<div class="omd" role="group" aria-label="Kind of match"><button data-om="quick" aria-pressed="${olMd()=='quick'}">${ic('fire',26)}<b>Quick match</b><small>Your team, straight to kickoff</small></button><button data-om="draft" aria-pressed="${olMd()=='draft'}">${ic('team',26)}<b>Draft match</b><small>Pick your players first</small></button></div>${plLeft()?`<button class="btn gold" id="olp">Play placement game ${(botMe().n||0)+1}</button>`:''}<button class="btn ${plLeft()?'b':'gold'}" id="olg">Find a match${n?`, ${n} online`:''}</button><button class="mc md_ cpe" id="olc_">${ic('cup',40)}<span><b>Online playoffs</b><small>${o.cup&&o.cup.st<2?'Your bracket is waiting':'8 players. Win 3 games and take the title'}</small></span></button><button class="btn b" id="oln">Give me a new name</button>`)+
 pastUI()+`<h3>Rankings</h3>${o.top.length?`<ol class="olr">${o.top.map((p,i)=>`<li class="${p[0]==m.name?'me':''}"><i>${i+1}</i><b>${p[0]}</b><small style="color:${tier(p[1])[2]}">${tier(p[1])[1]}</small><span>${p[2]} and ${p[3]}</span><em>${p[1]}</em></li>`).join('')}</ol>`:'<p class="ls">Nobody is ranked yet. Win a match and you are number one.</p>'}<p class="ls">Every game is 5 minutes, and both teams are equally strong. Wins raise your rating, more if they are ranked above you. Bot games count too, up to 1200. Leaving counts as a loss. Names are made up by the game, and there is no chat, only quick messages.</p>`;
 sheet(h+'<button class="btn b" id="olx">Back</button>');$('sheet').className='hub';$('sheet').scrollTop=y;
 document.querySelectorAll('#sheet [data-om]').forEach(b=>b.onclick=()=>{audio();save.om=b.dataset.om;store();o.key='';olDraw()});const on=(i,f)=>{if($(i))$(i).onclick=()=>{audio();f()}};on('olx',()=>{olStop();title()});on('olc_',cupOpen);on('mnr',monPage);on('olg',()=>olFind());on('ols',()=>{o.find=0;olSay('stop');o.key='';olDraw()});on('oln',()=>olSay('name'));on('olb',()=>cpuDraft());on('olp',()=>cpuDraft())}
// a real opponent always wins over the computer: whatever is running stops and the ranked draft opens
function olMatch(m){OL.cs=0;OL.find=0;OL.show=0;OL.me=m.me;if(SU){MP=null;vsOff();const R=SU.R;clearInterval(SU.iv);if(SU.un)SU.un();SU=null;try{R.leave()}catch(e){}}vsBack();title();$('olb_').hidden=true;lob.on=1;const md=m.md=='quick'?'quick':'draft';
 sheet(`<h2>Opponent found</h2><div class="olc"><div>${badge(m.opp)}<strong>${m.opp.r}</strong><small>rating</small></div><div><b>${m.opp.name}</b><small>${m.opp.w+m.opp.l?rcd(m.opp):'First ranked game'}</small></div>${rbar(m.opp.r)}</div><p role="status">${md=='quick'?'Quick match. Heading to the stadium.':'Draft match. Opening the draft room.'}</p>`);$('sheet').className='hub';if(navigator.vibrate)try{navigator.vibrate(120)}catch(e){}
 const on={me:m.me,opp:m.opp,id:m.id,md,cup:m.cup?{id:m.cup}:0},t0=performance.now();let gone_=0;const R=ROOM=wsRoom(m.id,'back',()=>{},{t:m.t,end:e=>olEnd(on,e)});on.R=R;
 R.presence({nm:m.me.name});const un=R.onPeers(()=>{const p=R.peers()[1];if(p&&!gone_&&performance.now()-t0>1500)go_()},()=>{});const go_=()=>{const p=R.peers()[1];if(gone_||!p)return;gone_=1;un();clearInterval(iv);startMP(p,m.id,m.f,on)};
 const iv=setInterval(()=>{if(R.peers()[1]&&performance.now()-t0>1500)go_();else if(performance.now()-t0>30000&&!gone_){gone_=1;un();clearInterval(iv);R.leave();online(1)}},400);on.stop=()=>{gone_=1;un();clearInterval(iv)}}
// the server has decided
function olEnd(on,e){on.e=e;if(on.stop&&!(SU&&SU.on==on)){on.stop();on.R.leave();if(on.cup)return cupOpen_();return online(1)}if(!SU||SU.on!=on)return;if(!SU.res)return olOver(e.void?'Match cancelled':e.win==1?SU.n+' left':'You lost the connection');olShow(on)}
function olShow(on){const e=on.e,x=$('olz');if(!e||!x)return;if(e.void)x.innerHTML='<p>This one does not count. Your rating is the same.</p>';else{if(OL)OL.me=e.me;const T0=tier(e.me.r-e.d),T1=tier(e.me.r);if(on.sc&&!on.past){on.past=1;if(on.sc[0]>on.sc[1])monWin();olPast({n:on.opp.name,s:on.sc,d:e.d})}x.innerHTML=`${e.d>0&&T1[0]>T0[0]?`<div class="tup" style="--c:${T1[2]}"><small>New tier</small><b>${T1[1]}</b></div>`:''}<div class="olc"><div>${badge(e.me)}<strong>${e.me.r}</strong><small>rating</small></div><div><b class="${e.d<0?'dn_':'up_'}">${e.same?'No change':e.d>0?'Up '+e.d:e.d<0?'Down '+-e.d:'No change'}</b><small>${e.same?'You two have already played 4 ranked games today':rcd(e.me)}</small><small>Ranked number ${e.me.rank}. Saved</small>${e.me.st>1?`<small class="stk_">${ic('fire',16)}${e.me.st} wins in a row</small>`:''}</div>${rbar(e.me.r)}</div>`}if($('olrm')&&!e.void&&on.sc&&!on.cup)$('olrm').hidden=false;clearInterval(on.iv);on.R.leave()}
function olOver(t,sc,bx=''){const on=SU.on;MP=null;vsOff();vsBack();SU.play=0;SU.res=1;home=true;show({});tip('');call('');low();$('bug').hidden=true;$('joy').hidden=true;
 sheet(`<h2>${t}</h2>${sc?`<p>Final score <b>${Math.max(...sc)} to ${Math.min(...sc)}</b>.</p>${clipBtn()}${bx}`:''}<div id="olz" role="status"><p>Checking the result with the server.</p></div><p id="olrs" role="status"></p><button class="btn b" id="olrm" hidden>Rematch</button><button class="btn gold" id="olq">Find another match</button><button class="btn b" id="hm">Back to rankings</button>`);$('olrm').onclick=()=>{if(!SU||SU.on!=on||on.ag)return;audio();on.ag=1;olSay('again',{id:on.id,m:on.md});$('olrm').textContent='Waiting for '+SU.n;setTimeout(()=>{if(on.ag&&$('olrm')&&SU&&SU.on==on){on.ag=0;$('olrm').textContent='Rematch';$('olrs').textContent='No answer from '+SU.n+' yet.'}},55000)};on.sc=sc||0;
 if(sc){const r=()=>on.R.raw({$r:sc});r();on.iv=setInterval(r,2000)}setTimeout(()=>{clearInterval(on.iv);if(!on.e&&$('olz')){$('olz').innerHTML='<p>The server did not answer. Your rating will update if both phones reported the score.</p>';on.R.leave()}},50000);
 const go=f=>()=>{audio();clearInterval(on.iv);if(on.e||!sc)suStop();else{clearInterval(SU.iv);if(SU.un)SU.un();SU=null;setTimeout(()=>on.R.leave(),25000)}online(f)};$('olq').onclick=go(1);$('hm').onclick=go(0);if(on.e)olShow(on);if(on.cup){$('olq').textContent='Back to the bracket';$('olq').onclick=()=>{go(0)();cupOpen_()};$('olrm').id='olrx_';$('hm').hidden=true}}

// ---- nobody in line: a bot near your own level. It gets harder when you win and easier when you lose ----
// bot games keep their own number, so the public rankings only ever count real people
const BN=['Raven','Bison','Viper','Comet','Falcon','Badger','Rhino','Panther','Hornet','Grizzly','Jaguar','Mustang'];
function botMe(){const b=save.bk;return b&&b.r>0?b:save.bk={r:OL&&OL.me?OL.me.r:1000,w:0,l:0}}
function botFor(){const r=Math.round(plLeft()&&!botMe().n?1000:clamp(botMe().r+(plLeft()?0:rnd(-45,45)),700,1700));let n;do n=BN[Math.random()*BN.length|0];while(n==botFor.l);botFor.l=n;return{name:'Bot '+n,r,hd:clamp((r-760)/700,.04,1),pick:clamp(.35+(r-800)/1000,.35,.95)}}
// the first three bot games decide where you start; winning big or losing close moves you further up
const PLN=3,plLeft=()=>{const m=OL&&OL.me;return m&&!(m.w+m.l)&&!m.pl&&(botMe().n||0)<PLN};
function plSend(){const m=OL&&OL.me,b=save.bk;if(m&&!(m.w+m.l)&&m.pl===0&&b&&(b.n||0)>=PLN&&OL.up)OL.ws.send(JSON.stringify({a:'place',r:Math.round(b.s||b.r)}))}
function botDone(w){const m=botMe(),k=m.n||0;if(plLeft()){const g=Math.min(21,Math.abs(G.sc[0]-G.sc[1])),st=[1,.8,.6][k],d=Math.round((w?70+g*4:-(40+g*5))*st),b=SU&&SU.on&&SU.on.bot||{r:1000};m.r=clamp(Math.round((k?m.r:1000)+d),700,1400);w?m.w++:m.l++;m.n=k+1;if(m.n>=PLN){m.s=clamp(m.r,800,1200);plSend()}store();return{d,m,b,k:m.n}}
 const b=SU&&SU.on&&SU.on.bot||{r:1000},tie=G.sc[0]==G.sc[1],s=tie?.5:w?1:0,M=OL&&OL.me,r0=M?M.r:m.r,q=save.bq=(save.bq||[]).slice(-40),r1=r0>=1200?r0:clamp(Math.round(r0+24*(s-1/(1+10**((b.r-r0)/400)))),100,1200);
 q.push({i:Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join(''),r:b.r,s});m.r=r1;if(!tie)w?m.w++:m.l++;store();return{d:r1-r0,m,b,q:q[q.length-1].i}}
// a bot game is written down on the phone first and crossed off only when the server says it has it
const placed_=()=>{const m=OL&&OL.me;return m&&(m.w+m.l||m.pl)};
function botSend(){const q=save.bq&&save.bq[0];if(q&&OL&&OL.up&&OL.ws.readyState==1&&placed_())OL.ws.send(JSON.stringify({a:'bot',...q}));else if(!q&&placed_()&&botMe().r!=OL.me.r){botMe().r=OL.me.r;store()}}
function botAck(m){save.bq=(save.bq||[]).filter(q=>q.i!=m.bk);store();botUI(m)}
const botCard=(r,d,ok)=>`<div class="olc"><div>${badge({r,pl:1,w:0,l:0})}<strong>${r}</strong><small>rating</small></div><div><b class="${d<0?'dn_':'up_'}">${d<0?'Down '+-d:d?'Up '+d:'No change'}</b><small>${ok?'Saved':OL&&OL.up?'Saving':'Saved on your phone. It counts online when you are connected'}</small><small>${r>=1200?'From 1200 on, only games against people move it':rcd(botMe())+' against bots'}</small></div>${rbar(r)}</div>`;
function botUI(m){const x=$('olv');if(x&&x.dataset.i==m.bk)x.innerHTML=botCard(m.me.r,m.d||0,1)}
function cpuDraft(){OL.show=0;const md=olMd(),bot=botFor(),them={nm:bot.name,su:{e:2,g:0,md:'',m:md=='quick'?'fast':'draft',tm:(HT+3+(Math.random()*28|0))%32,ok:1,pk:[],fs:null}},R={presence:async()=>{},peers:()=>[{peer:'me',presence:{}},{peer:'cpu',presence:them,updatedAt:performance.now()}],onPeers:()=>()=>{},join:async()=>R,leave:async()=>{}};
 const id='cpu'+Math.random().toString(36).slice(2,9);ROOM=R;startMP({peer:'cpu',presence:them},id,Math.random()<.5,{cpu:them,me:{name:'You'},opp:{name:bot.name},bot,md})}
function cpuPick(D,n){if(D.k>=14||D.me||n-SU.at<1300+D.k*37%900)return;const P=draftPool(SU.id+SU.g),have=new Set(D.T[1].map(i=>P[i].s)),L=P.map((p,i)=>i).filter(i=>!D.used[i]&&!have.has(P[i].s)).sort((a,b)=>P[b].o-P[a].o);SU.on.cpu.su.pk.push(L[Math.random()<SU.on.bot.pick?0:Math.min(1+(Math.random()*2|0),L.length-1)])}
function cpuGo(q){const T=suTeams(q),R=rosters(q),lead_=leadMe();SU.play=1;HT0=HT;if(HT!=T[0]){HT=T[0];rebrand()}MODE='vd';VEN=-1;const B=SU.on.bot;LDIF=B.r<950?0:B.r<1250?1:2;if(OL&&OL.find){OL.find=0;olSay('stop')}home=false;newGame(6,vsUps(R[0]),{hd:B.hd,poss:lead_?0:1,ko:1,foe:LG[T[1]],op:T[1],oup:vsUps(R[1]),vr:R});opened();presnap();olBan()}
function vdLeave(){$('olb_').hidden=true;if(SU&&SU.on&&SU.on.cup){save.cq={id:SU.on.cup.id,s:0,sc:[0,7]};store();suStop();vsBack();return OL?cupOpen_():online()}if(SU)suStop();vsBack();if(OL){online();if(OL.find)olSay('find',{m:olMd()})}else title()}
function vdFinish(){if(SU&&SU.on&&SU.on.cup)return cupDone();if(G.sc[0]>G.sc[1])monWin();const fb=finBox(G.sc[0]>G.sc[1],G.sc[0]>G.sc[1]?'You beat '+SU.n:SU.n+' wins'),pg=postGame(),w=G.sc[0]>G.sc[1],sc=G.sc,{d,m,b,k,q}=botDone(w);olPast({n:SU.n,s:sc.slice(),d:k?0:d});$('olb_').hidden=true;home=true;show({});tip('');call('');low();$('bug').hidden=true;SU.play=0;SU.res=1;sheet(`${fb}${k?`<div class="olc"><div><b>Placement</b><strong>${k} of ${PLN}</strong><small>games played</small></div><div>${k<PLN?`<b>${PLN-k} to go</b><small>${w?'The next bot will be tougher':'The next bot will be easier'}</small>`:`<b class="up_">You start at ${m.s}</b><small style="color:${tier(m.s)[2]}">${tier(m.s)[1]}</small><small>Now play real people to move up</small>`}</div></div>`:`<div id="olv" data-i="${q}" role="status">${botCard(m.r,d,0)}</div>`}${k&&k<PLN?`<button class="btn gold" id="cq">Play placement game ${k+1}</button><button class="btn b" id="ag">Find a match</button>`:`<button class="btn gold" id="ag">Find a match</button><button class="btn b" id="cq">Play another bot</button>`}<button class="btn b" id="hm">Home</button>${pg}`);
 if(q){botSend();setTimeout(()=>{const x=$('olv');if(x&&x.dataset.i==q&&(save.bq||[]).some(b=>b.i==q)){const u=OL&&OL.up;if(OL)OL.up=0;x.innerHTML=botCard(m.r,d,0);if(OL)OL.up=u}},6000)}$('ag').onclick=()=>{audio();suStop();vsBack();online(1)};$('cq').onclick=()=>{audio();suStop();vsBack();if(!OL)online(1);cpuDraft()};$('hm').onclick=()=>{audio();suStop();vsBack();olStop();title()}}
// opened from an invite link
function invited(){if(!window.WEBSITE)return;const c=code_(new URLSearchParams(location.search).get('join'));if(c.length!=5)return;history.replaceState(null,'','/');webLobby(c)}

// ---- two friends in one room: pick a mode, pick teams or draft, then play as many games as you like ----
let SU=null,HT0=-1;
const DP=[0,1,2,5,6,7,8],SNAKE=[0,1,1,0,0,1,1,0,0,1,1,0,0,1],VSM={teams:['Pick teams','You each choose one of the 32 teams','tab'],draft:['Draft players','28 players, 7 rounds, build your team','team'],quick:['Quick game','Two random teams, straight to kickoff','fire']};
const seed_=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return()=>{h=h+0x6D2B79F5>>>0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const shuf=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},nm_=r=>F1[r()*F1.length|0]+' '+F2[r()*F2.length|0];
// every team adds up to the same total, so the choice is about style: each has one star and one weak spot
function teamRos(i){const r=seed_('team'+i),o=shuf([5,4.5,4,3.5,3,2.5,2],r),R=[];DP.forEach((s,k)=>R[s]={s,n:nm_(r),o:o[k],id:'t'+i+s});return fill_(R,r)}
const fill_=(R,r)=>{for(const s of[3,4,9])R[s]={s,n:nm_(r),o:3.5};return R};
function draftPool(k){const r=seed_('draft'+k),L=[],u=shuf(F2.slice(),r);DP.forEach(s=>{const K=shuf([0,1,2,r()*3|0],r);shuf([r()<.5?5:4.5,4,3+(r()*2|0)/2,2+(r()*2|0)/2],r).forEach((o,j)=>L.push({s,o,k:K[j],n:F1[r()*F1.length|0]+' '+u[L.length],id:'d'+k+L.length}))});return L}
// what each player is known for; every skill really changes how his team plays
const SKILL={0:[['Deadeye','Passes land closer to the target',{arm:.5}],['Field general','More time before the rush arrives',{line:.6}],['Playmaker','His receivers hold on to more passes',{hands:.6}]],1:[['Bruiser','Runs through more tackles',{juke:1}],['Speedster','Ball carriers are faster',{legs:.6}],['Extra blocker','More time before the rush arrives',{line:.5}]],2:[['Burner','Receivers are faster',{legs:.7}],['Sure hands','Fewer dropped passes',{hands:.8}],['All around','A bit faster with better hands',{legs:.35,hands:.4}]],5:[['Brick wall','More time before the rush arrives',{line:.7}],['Road grader','Runs through more tackles',{juke:1}],['Steady','More time, and calmer throws',{line:.4,arm:.2}]],6:[['Sack artist','Your rush gets there sooner',{rush:.7}],['Disruptor','Faster rush and tighter coverage',{rush:.4,cover:.25}],['Wrecker','Your rush gets there sooner',{rush:.6}]],7:[['Ball hawk','Tighter coverage',{cover:.5}],['Blitzer','Your rush gets there sooner',{rush:.5}],['Two way','Faster rush and tighter coverage',{rush:.25,cover:.3}]],8:[['Lockdown','Much tighter coverage',{cover:.8}],['Press corner','Tighter coverage, faster rush',{cover:.45,rush:.25}],['Shadow','Tighter coverage',{cover:.65}]]};
function vsUps(R){const u=vsBase(R);for(const p of R)if(p&&p.k!==undefined)for(const[a,v]of Object.entries(SKILL[p.s][p.k][2]))u[a]+=v;return u}
function vsBase(R){const o=s=>R[s].o-3.5;return{arm:o(0)*.5,focus:0,legs:(o(1)+o(2)*2)*.3,hands:o(2)*.7,juke:R[1].o>=4.5?1:0,line:o(5)*.8,rush:o(6)*.8+o(7)*.2,cover:(o(8)*.75+o(7)*.25)*.9}}
const arr_=(a,m)=>Array.isArray(a)?a.filter(v=>Number.isInteger(v)&&v>=0&&v<m).slice(0,7):[];
async function startMP(p,id,first,on){
 lob.on=0;if(lob.un)lob.un();lob.un=null;clearInterval(lob.tm);const n=on?on.opp.name:nick(p.presence.nm)||'Coach';home=true;
 sheet(`<h2>Joining ${n}</h2><p>One moment.</p>`);$('sheet').className='hub';let R;
 try{R=await ROOM.join('g-'+id)}catch(e){sheet('<h2>Could not connect</h2><p>The live game would not open. Both of you go back and try again.</p><button class="btn" id="bk">Back</button>');$('bk').onclick=()=>lobby();return}
 SU={R,opp:p.peer,n,id,first,g:0,md:'',cur:'',tm:HT,ok:0,pk:[],fs:null,at:performance.now(),seen:performance.now(),play:0,res:0,key:'',ser:[0,0],flt:'best',sel:-1,qd:-1,on:on||null};if(on&&on.cpu)SU.cpu=1;hello({st:1});
 SU.un=R.onPeers(()=>suDraw(),()=>{if(MP&&MP.R==R)gone('The connection closed');else suEnd('The connection closed.')});SU.iv=setInterval(suTick,400);suPub();suDraw()}
function suPub(){if(SU)SU.R.presence({gm:null,in:null,bx:null,nm:SU.on?SU.on.me.name:nick(save.nick)||'Coach',su:{e:2,g:SU.g,md:SU.first?SU.md:'',m:SU.cur,tm:SU.tm,ok:SU.ok,pk:SU.pk,fs:SU.fs},cu:cuPub(SU.tm)}).catch(()=>{})}
function suPeer(){const p=SU.R.peers().find(p=>p.peer==SU.opp);if(!p||!p.presence)return null;const q=p.presence,s=q.su;if(!SU.on&&nick(q.nm))SU.n=nick(q.nm);return!s||typeof s!='object'?{}:{g:num(s.g,-1),md:VSM[s.md]?s.md:'',m:s.m,tm:LG[s.tm]?s.tm:0,ok:s.ok==1,pk:arr_(s.pk,28),fs:s.fs,cu:q.cu}}
function suStop(){if(!SU)return;clearInterval(SU.iv);if(SU.un)SU.un();const R=SU.R;SU=null;try{R.leave()}catch(e){}hello({st:2})}
function suEnd(msg){if(!SU||SU.play)return;if(SU.on)return SU.cpu?0:olOver(SU.n+' left');const n=SU.n;suStop();vsBack();home=true;if(window.WEBSITE)return webLobby('',msg);sheet(`<h2>Room closed</h2><p>${msg}</p><button class="btn" id="bk">Find another game</button><button class="btn b" id="hm">Home</button>`);$('sheet').className='hub';$('bk').onclick=()=>{title();lobby()};$('hm').onclick=title}
function vsBack(){if(cuO){cuO=null;cuPut()}if(HT0>=0){const h=HT0;HT0=-1;if(HT!=h){HT=h;rebrand()}}}
const leadMe=()=>!!SU.first==(SU.g%2==0);
// whose turn it is follows from the two pick lists alone, so both phones always agree
function draftNow(q){const L=[SU.pk,q.pk],ix_=[0,0],T=[[],[]],used={};let k=0;for(;k<14;k++){const w=(SNAKE[k]==0)==leadMe()?0:1,v=L[w][ix_[w]];if(v===undefined)break;ix_[w]++;used[v]=w+1;T[w].push(v)}return{k,me:k<14&&(SNAKE[k]==0)==leadMe(),used,T}}
const rosOf=(v,P,r)=>{const R=[];for(const i of v)R[P[i].s]=P[i];return r?fill_(R,r):R};
function rosters(q){if(SU.cur!='draft'){const t=suTeams(q);return t.map(teamRos)}const P=draftPool(SU.id+SU.g),D=draftNow(q),a=leadMe()?0:1;return[0,1].map(w=>rosOf(D.T[w],P,seed_('fill'+SU.id+SU.g+(w?1-a:a))))}
function suTeams(q){if((SU.cur=='draft'||SU.cur=='fast')&&SU.tm==q.tm){const o=(SU.tm+7+(seed_('kit'+SU.id)()*18|0))%32;return SU.first?[SU.tm,o]:[o,q.tm]}if(SU.cur!='quick')return[SU.tm,q.tm];const r=seed_('quick'+SU.id+SU.g),a=r()*32|0,b=(a+1+(r()*31|0))%32;return leadMe()?[a,b]:[b,a]}
function suTick(){if(!SU)return;const n=performance.now(),q=suPeer();if(q)SU.seen=n;if(SU.play)return;if(n-SU.seen>14000)return SU.res?suDraw():suEnd(SU.n+' left.');
 if(q&&SU.cur=='draft'&&q.m=='draft'&&q.g==SU.g&&!SU.res){const D=draftNow(q),left=Math.ceil((D.k?20:30)-(n-SU.at)/1000);if($('tmr'))$('tmr').textContent=D.k<14?Math.max(0,left):'';const bar=$('tbr');if(bar)bar.style.transform=`scaleX(${clamp(left/(D.k?20:30),0,1)})`;if($('tmr'))$('tmr').className='tmr'+(left<=5?' low':'');if(D.me&&left<=0)suPick(best_(D));if(SU.cpu)cpuPick(D,n);if(SU.on&&!SU.cpu&&D.k==14&&!SU.ok&&n-SU.at>15000){SU.ok=1;suPub()}}suDraw()}
function best_(D){const P=draftPool(SU.id+SU.g),have=new Set(D.T[0].map(i=>P[i].s));let b=-1;P.forEach((p,i)=>{if(!D.used[i]&&!have.has(p.s)&&(b<0||p.o>P[b].o))b=i});return b}
function suPick(i){const q=suPeer();if(!q||q.g!=SU.g)return;const P=draftPool(SU.id+SU.g),D=draftNow(q);if(!D.me||D.used[i]||!P[i]||D.T[0].some(j=>P[j].s==P[i].s))return;SU.pk.push(i);SU.sel=-1;SU.qd=-1;suPub();suDraw()}
// ---- the draft room ----
const face_=(t,p)=>face(t,p.s,p.n,p.id),pos_=s=>POS[s][0],gradeOf=R=>{const v=DP.reduce((a,s)=>a+(R[s]?R[s].o:0),0)/7;return v>=4.3?'A+':v>=4?'A':v>=3.7?'B+':v>=3.4?'B':v>=3.1?'C+':v>=2.8?'C':'D'};
function slots(t,l,R,on){return`<div class="ds ${on?'on':''}" style="--c:${LG[t][1]};--c2:${LG[t][3]}"><b>${l}</b>${DP.map(s=>{const p=R[s];return`<span class="${!p?'no':p.o>=4.5?'hi':p.o<=2.5?'lo':''}"><small>${pos_(s)}</small>${p?rate(p.o):''}</span>`}).join('')}</div>`}
function draftUI(D,q,N){const P=draftPool(SU.id+SU.g),k=D?D.k:0,tt=suTeams(q),R=[0,1].map(w=>rosOf(D?D.T[w]:[],P)),have=new Set(DP.filter(s=>R[0][s])),U=D?D.used:{},lead=leadMe();
 if(k==14){const g=R.map(gradeOf);return`<h2>The teams are set</h2><div class="stk"><div class="dg"><div style="--c:${LG[tt[0]][1]}"><small>You</small><b>${g[0]}</b></div><div style="--c:${LG[tt[1]][1]}"><small>${N}</small><b>${g[1]}</b></div></div><button class="btn gold" id="rdy">${SU.ok?`Waiting for ${N}`:q.ok?`${N} is ready. Start the game`:'Start the game'}</button></div>${DP.map(s=>{const[a,b]=[R[0][s],R[1][s]],c=(p,t,w)=>`<div class="${w?'w':''}" style="--c:${LG[t][1]}">${face_(t,p)}<span><b>${sur(p.n)}</b><small>${SKILL[s][p.k][0]}</small></span><em>${rate(p.o)}</em></div>`;return`<div class="dm">${c(a,tt[0],a.o>b.o)}<i>${pos_(s)}</i>${c(b,tt[1],b.o>a.o)}</div>`}).join('')}`}
 // the board: best players at spots you still need, or one position
 if(SU.flt!='best'&&!DP.includes(SU.flt))SU.flt='best';const best=SU.flt=='best',L=P.map((p,i)=>i).filter(i=>best?!U[i]&&!have.has(P[i].s):P[i].s==SU.flt).sort((a,b)=>(U[a]?1:0)-(U[b]?1:0)||P[b].o-P[a].o),can=i=>D&&!U[i]&&!have.has(P[i].s);
 if(SU.sel>=0&&!can(SU.sel))SU.sel=-1;if(SU.qd>=0&&!can(SU.qd))SU.qd=-1;const me=D&&D.me,sel=SU.sel>=0?SU.sel:me?best_(D):SU.qd,sp=P[sel];
 return`<div class="stk dr"><h2 class="${me?'my':''}">${me?'Your pick':N+' is picking'}<span id="tmr" class="tmr"></span></h2><div class="tbar"><i id="tbr"></i></div><div class="do">${SNAKE.map((w,j)=>`<i class="${j<k?'dn':j==k?'cu':''}" style="background:${LG[tt[(w==0)==lead?0:1]][1]}"></i>`).join('')}</div>${slots(tt[0],'You',R[0],me)}${slots(tt[1],N,R[1],!me)}
 <div class="fl"><button data-ft="best" aria-pressed="${best}">Best</button>${DP.map(s=>`<button data-ft="${s}" aria-pressed="${SU.flt===s}" class="${have.has(s)?'ok':''}">${pos_(s)}</button>`).join('')}</div></div>
 <div class="pgr">${L.map(i=>{const p=P[i],w=U[i];return`<button class="pc ${w?'tk_':have.has(p.s)?'fl_':''} ${i==sel?'sel':''}" data-sl="${i}" ${can(i)?'':'disabled'} style="--c:${LG[tt[w==2?1:0]][1]};--c2:${LG[tt[w==2?1:0]][3]}"><em>${rate(p.o)}</em><u class="ps">${pos_(p.s)}</u>${face_(tt[w==2?1:0],p)}<b>${sur(p.n)}</b><small>${w?(w==1?'Yours':N):SKILL[p.s][p.k][0]}</small></button>`}).join('')}</div>
 <div class="db">${sp?`<div style="--c:${LG[tt[0]][1]}">${face_(tt[0],sp)}<span><b>${sp.n}</b><small>${POS[sp.s][1]}, ${rate(sp.o)}</small><small class="skl"><b>${SKILL[sp.s][sp.k][0]}.</b> ${SKILL[sp.s][sp.k][1]}</small></span></div>${me?`<button class="btn gold" data-dp="${sel}">Draft ${sur(sp.n)}</button>`:`<button class="btn ${SU.qd==sel?'gold':'b'}" data-qd="${sel}">${SU.qd==sel?'Saved as your next pick':'Save as my next pick'}</button>`}`:`<p class="ls">Tap a player to line up your next pick.</p>`}</div>`}
function drafted(D,q){ // tell both rooms who just went
 const P=draftPool(SU.id+SU.g),w=(SNAKE[D.k-1]==0)==leadMe()?0:1,i=D.T[w][D.T[w].length-1],p=P[i];if(!p)return;const t=suTeams(q)[w],e=$('dan');e.innerHTML=`<div style="--c:${LG[t][1]};--c2:${LG[t][3]}">${face_(t,p)}<span><small>Pick ${D.k}. ${w?SU.n+' drafts':'You draft'}</small><b>${p.n}</b><small>${POS[p.s][1]}, ${rate(p.o)}</small></span></div>`;e.hidden=false;e.style.animation='none';void e.offsetWidth;e.style.animation='';clearTimeout(drafted.t);drafted.t=setTimeout(()=>{e.hidden=true},2100)}
// a short box score: each phone counts the plays it ran itself and tells the other
function myBox(){let p=0,r=0;const P=G.ps||{};for(const k in P)if(k[0]=='0'){p+=num(P[k].py);r+=num(P[k].ry)}return[Math.round(p),Math.round(r)]}
function vsBox(){const a=myBox(),b=Array.isArray(MP.bx)?MP.bx.map(v=>num(v)):[0,0],row=(l,i)=>`<tr><td>${a[i]}</td><th>${l}</th><td>${b[i]||0}</td></tr>`;return a[0]+a[1]+b[0]+b[1]!=0?`<table class="bx"><tr><td>You</td><th></th><td>${MP.n}</td></tr>${row('Passing yards',0)}${row('Rushing yards',1)}</table>`:''}

function suMode(m){SU.cur=m;SU.ok=m=='quick'||m=='fast'?1:0;SU.pk=[];SU.at=performance.now();suPub()}
const units=R=>`<div class="un">${DP.map(s=>{const p=R[s];return`<span class="${!p?'no':p.o>=4.5?'hi':p.o<=2.5?'lo':''}"><small>${POS[s][0]}</small><b>${p?rate(p.o):'-'}</b></span>`}).join('')}</div>`;
const sideCard=(t,l,s,R)=>`<div class="vc" style="--c:${LG[t][1]};--c2:${LG[t][3]}"><svg viewBox="0 0 40 40" aria-hidden="true">${crest(t)}</svg><div><small>${l}</small><b>${LG[t][0]}</b><small>${s}</small></div>${units(R)}</div>`;
function suDraw(){if(!SU||SU.play||SU.on&&SU.res)return;const q=suPeer(),n=performance.now();
 if(SU.res){const e=$('rst');if(e)e.textContent=!q&&n-SU.seen>3000?SU.n+' left.':q&&q.g>SU.g?SU.n+' wants a rematch.':'';if($('rm'))$('rm').disabled=!q&&n-SU.seen>3000;return}
 const here=q&&q.g==SU.g;if(here){const m=SU.on?SU.on.md=='quick'?'fast':'draft':SU.first?SU.md:q.md;if(m!=SU.cur){suMode(m);SU.key=''}}
 const sync=here&&q.m==SU.cur&&SU.cur,D=sync&&SU.cur=='draft'?draftNow(q):null;if(D&&D.k!=SU.dk){const was=SU.dk;SU.dk=D.k;SU.at=n;if(D.k>0&&was>=0&&D.k>was)drafted(D,q);if(D.me&&SU.qd>=0&&!D.used[SU.qd]){const i=SU.qd;SU.qd=-1;SU.at=n;setTimeout(()=>{if(SU&&!SU.play)suPick(i)},500)}}
 if(sync&&SU.ok&&q.ok&&(!D||D.k==14))return suGo(q);
 const slow=!q||q.g===undefined?n-SU.at>9000:0,key=JSON.stringify([here,q&&[q.g,q.m,q.tm,q.ok,q.pk],SU.cur,SU.tm,SU.ok,SU.pk,slow,SU.n,SU.flt,SU.sel,SU.qd]);if(key==SU.key&&$('suX'))return;SU.key=key;
 const y=$('sheet').scrollTop,keep=SU.scr==SU.cur+(D?D.k==14:'');SU.scr=SU.cur+(D?D.k==14:'');let h='',N=SU.n;const back='<button class="btn b" id="suX">Leave</button>';
 if(!here)h=`<h2>${N}</h2><p>${slow?`Still waiting. If this stays here, ask ${N} to refresh the page so you both have the newest game.`:q&&q.g<SU.g?`Waiting for ${N} to tap Rematch.`:'Connecting.'}</p>`+back;
 else if(!SU.cur)h=SU.first?`<h2>How do you want to play?</h2><p>${N} is here. Pick a mode.</p>${Object.keys(VSM).map(k=>`<button class="mc md_ vm" data-md="${k}" style="--c:${{teams:'#1b73a6',draft:'#b3202c',quick:'#2f5a34'}[k]}"><span class="ln">${ic(VSM[k][2],34)}</span><span><b>${VSM[k][0]}</b><small>${VSM[k][1]}</small></span></button>`).join('')}`+back:`<h2>You are in</h2><p>${N} is picking the mode: teams, a draft, or a quick game.</p>`+back;
 else if(SU.cur=='quick'||SU.cur=='fast')h=`<h2>Quick game</h2><p>Starting.</p>`+back;
 else if(SU.cur=='teams')h=`<h2>Pick your team</h2><div class="stk">${sideCard(SU.tm,'You',SU.ok?'Ready':'Tap Ready when you are set',teamRos(SU.tm))}${sideCard(q.tm,N,q.ok?'Ready':'Still choosing',teamRos(q.tm))}<button class="btn gold" id="rdy">${SU.ok?`Waiting for ${N}. Tap to change`:'Ready'}</button></div><p class="ls">Every team is equally strong overall. Gold is its star, red is its weak spot.</p><div class="tg">${LG.map((T,i)=>`<button data-vt="${i}" aria-pressed="${i==SU.tm}" style="background:${T[1]}" ${SU.ok?'disabled':''}><svg viewBox="0 0 40 40" aria-hidden="true">${crest(i)}</svg><span>${T[2]}<b>${T[0]}</b></span></button>`).join('')}</div>${SU.first?'<button class="btn b" id="cm">Change mode</button>':''}`+back;
 else h=draftUI(D,q,N)+back;
 sheet(h);$('sheet').className='hub';$('sheet').scrollTop=keep?y:0;$('suX').onclick=()=>{audio();if(!SU.on){suStop();return title()}if(!SU.cpu&&!SU.xx){SU.xx=1;$('suX').textContent='Leave? This counts as a loss';return}suStop();vsBack();online()};
 const on_=(s,f)=>document.querySelectorAll('#sheet '+s).forEach(b=>b.onclick=()=>{audio();f(b)});
 on_('[data-md]',b=>{SU.md=b.dataset.md;suMode(SU.md);SU.key='';suDraw()});on_('[data-vt]',b=>{SU.tm=+b.dataset.vt;suPub();suDraw()});on_('[data-dp]',b=>suPick(+b.dataset.dp));on_('[data-sl]',b=>{SU.sel=+b.dataset.sl;suDraw()});on_('[data-qd]',b=>{const i=+b.dataset.qd;SU.qd=SU.qd==i?-1:i;SU.sel=i;suDraw()});on_('[data-ft]',b=>{SU.flt=b.dataset.ft=='best'?'best':+b.dataset.ft;$('sheet').scrollTop=0;suDraw()});
 if($('rdy'))$('rdy').onclick=()=>{audio();if(SU.cur=='draft'&&SU.ok)return;SU.ok=SU.ok?0:1;suPub();suDraw()};if($('cm'))$('cm').onclick=()=>{audio();SU.md='';suMode('');SU.key='';suDraw()}}
function suGo(q){if(SU.cpu)return cpuGo(q);const T=suTeams(q);cuSee(q,T[1],T[0]);const R=rosters(q),h=[...(SU.id+SU.g)].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7),lead_=leadMe();SU.play=1;SU.res=0;
 MP={R:SU.R,opp:SU.opp,n:SU.n,id:SU.id,ros:R,in:{a:0,w:0,cov:'c3',g:'',rdy:0,j:0},sa:0,sw:0,ring:[],ri:0,last:0,seen:performance.now(),tx:0,hu:-9,off:1e15,lat:.04,sn:0};SU.R.presence({rx:[0,0]}).catch(()=>{});sayUI();$('emo').hidden=false;
 HT0=HT;if(HT!=T[0]){HT=T[0];rebrand()}MODE='';VEN=-1;home=false;newGame(6,vsUps(R[0]),{clock:300,wind:h%19-9,poss:lead_?0:1,ko:1,v:1,foe:LG[T[1]],op:T[1],oup:vsUps(R[1])});G.wx=(h>>>5)%7;opened();send(1);presnap();{const e=$('vsm');e.innerHTML=`<div>${sideCard(T[0],'You',R[0][0].n,R[0])}<b>vs</b>${sideCard(T[1],SU.n,R[1][0].n,R[1])}</div>`;e.hidden=false;e.style.animation='none';void e.offsetWidth;e.style.animation='';setTimeout(()=>{e.hidden=true},2400);MP.t0=performance.now()+2300}}
function gone(w){if(!MP||MP.over)return;MP.over=1;if(SU&&SU.on)return olOver(SU.n+' left');const n=MP.n;closeMP();vsBack();home=true;show({});tip('');call('');low();$('bug').hidden=true;$('joy').hidden=true;sheet(`<h2>Game stopped</h2><p>${w}. ${n} is no longer in this game.</p><button class="btn" id="bk">Find another game</button><button class="btn b" id="hm">Home</button>`);$('bk').onclick=()=>{title();lobby()};$('hm').onclick=title}
function closeMP(){MP=null;vsOff();suStop()}

// ---- sending ----
const GK=['clock','los','first','down','pat','ko','ot','wind','fresh','fd','v','over','kx','ky','kz','kT','ksx','ksy','kl'];
function packG(){// in the middle of a play only the clock moves. The whole state still goes out a few times a second, and always between plays
 if(S.ph!='pre'&&S.ph!='dead'&&S.t>1.2&&!G.over&&(MP.gk=(MP.gk||0)+1)%8)return{v:G.v,clock:Math.round(G.clock*10)/10,los:q2_(G.los*20)/20,first:q2_(G.first*20)/20};
 const o={sc:G.sc,p:G.poss,m:MP.msg||'',tm:[toLeft(1),toLeft(0)],tu:G.tu||0};for(const k of GK){const v=G[k]||0;if(k=='clock')o[k]=Math.round(v*10)/10;else if(v||k=='v')o[k]=typeof v=='number'?Math.round(v*100)/100:v}return o}
// after the snap the other phone is told how the ball is being handed around, so it can show the same exchange
const spOf=()=>{const P=S.play;return P?[P.rpo?1:P.fl?2:P.tp!==undefined?3:P.run!==undefined?4:0,P.run>0?1:-1,S.mesh?1:0,S.got?1:0,qk_(S.pl||0)]:0},plO=()=>MP&&G.poss?S.sp:S.play;
const fmOf=P=>[P.f||'spread',P.run===undefined?0:P.run>0?1:-1,P.by>=0?P.by:-1,P.tp===undefined?'':P.tp,P.snk?1:0,P.run===undefined?0:1];
function pack(){
 const P=[],X=[];S.all.forEach((p,i)=>{P.push(q2_(p.x*20),q2_(p.y*20),q2_(p.vx*10),q2_(p.vy*10));const f=[p.fall,p.stun,p.catch,p.arm,p.leap,p.dive||0,p.push?1:0];if(f.some(v=>v>0))X.push([i,...f.map(v=>Math.round((v||0)*50)/50)])});
 const b=S.ball,k=S.k,r=S.res,m={ph:PHS.indexOf(S.ph),t:qk_(S.t),P,X,sp:S.ph=='pass'||S.ph=='hand'||S.ph=='air'?spOf():0,r:ix(S.run),u:ix(S.u),rb:S.rb,sc:S.scr,ko:S.ko,bu:q1_(S.burst||0),d:S.dir||0,c:Math.round(performance.now()),rt:MP.it?[MP.it,Math.round(performance.now()-MP.ita)]:0,bk:S.wr[1].role=='rb'?1:0,cd:S.cad>0?1:0,fm:S.ph=='pre'&&S.play&&!S.play.fk&&!S.k&&!S.ko?fmOf(S.play):0,ty:S.type,g:S.gap,w:S.wrap?1:0,tw:S.play&&S.play.tp!==undefined?1:0};
 if(b)m.b=[b.x0,b.y0,b.z0,b.tx,b.ty,b.T,b.t,b.vz,b.x,b.y,b.z].map((v,i)=>i==5||i==6?qk_(v||0):Math.round((v||0)*100)/100).concat(ix(b.w),b.type||'');
 if(S.loose)m.l=[S.loose.x,S.loose.y,S.loose.z,S.loose.vx,S.loose.vz].map(v=>Math.round(v*100)/100);
 if(k)m.k=[k.type,k.stage,q1_(k.t),k.pow,k.ang,k.on?1:0];
 if(S.ph=='dead'&&r){const{p,...q}=r;for(const k in q)if(typeof q[k]=='number')q[k]=Math.round(q[k]*100)/100;m.e={...q,p:ix(p)}}for(const k in m)if(m[k]===0&&k!='ph'&&k!='t'&&k!='u'&&k!='r'&&k!='c')delete m[k]
 return m}
// while your thumb is down, your own phone decides where your defender is; the other phone follows it
const LIVE=['pass','hand','air','run'],own_=p=>p&&p==S.u&&S.joy&&LIVE.includes(S.ph)&&!(p.fall>0)&&!(p.stun>0)&&!p.push;
function send(force){if(!MP)return;const n=performance.now();const N=MP.R.net&&MP.R.net();if(!force&&n-MP.tx<(N&&N.direct?14:30))return;MP.tx=n;if(N&&N.ms>0)MP.lat+=(Math.min(N.ms/1000,.12)-MP.lat)*.08;if(G.poss){const u=S.u;MP.in.t=Math.round(n);MP.in.p=own_(u)?[ix(u),Math.round(u.x*20),Math.round(u.y*20),Math.round(u.vx*10),Math.round(u.vy*10)]:0}
 if(G.poss==0||G.over)MP.R.presence({gm:{g:packG(),s:pack(),ev:MP.ring.map(({at_,...o})=>o)},in:null,bx:myBox(),...(MP.met&&S.ph!='dead'?{su:null}:{})}).catch(()=>{});
 else MP.R.presence({...(MP.keep?{gm:MP.keep}:{gm:null}),in:{v:G.v,...MP.in},...(MP.met?{su:null}:{})},MP.now_).catch(()=>{})}
// what just happened, numbered, so the other side plays each sound and call once
function logEv(){if(!MP||G.poss)return;for(const e of ev){const o={...e,i:++MP.ri};if(o.p&&typeof o.p=='object')o.p=ix(o.p);for(const k in o)if(o[k]&&typeof o[k]=='object')delete o[k];else if(typeof o[k]=='number')o[k]=Math.round(o[k]*100)/100;o.at_=performance.now();MP.ring.push(o)}while(MP.ring.length>7||MP.ring.length&&performance.now()-MP.ring[0].at_>1500)MP.ring.shift()}

// ---- receiving ----
const num=(v,d=0)=>typeof v=='number'&&isFinite(v)?v:d;
function poll(){const p=MP.R.peers().find(p=>p.peer==MP.opp);if(p&&p.presence&&(p.presence.gm||p.presence.in))MP.met=1;if(p&&(p.updatedAt!=MP.ua)){MP.ua=p.updatedAt;MP.seen=performance.now()}
 if(p&&p.presence&&p.presence.lv){gone('They left');return null}const idle=performance.now()-MP.seen;if(idle>30000||!p&&idle>12000){gone('They left');return null}MP.lag=idle>4000;return p?p.presence:null}
function adopt(g){if(!Array.isArray(g.sc))return; // the other side finished a play: take over their result, seen from this side
 const o={sc:[num(g.sc&&g.sc[1]),num(g.sc&&g.sc[0])],poss:g.p?0:1};for(const k of GK)o[k]=num(g[k]);o.los=clamp(o.los,1,99);Object.assign(G,o);G.two=0;MP.keep=null;MP.ring=[];MP.ri=0;MP.last=0;MP.in.rdy=0;MP.in.a=MP.in.w=MP.sa=MP.sw=0;MP.in.p=0;MP.in.tc=0;MP.tcs=MP.tcn=0;MP.lw=null;MP.hu=-9;if(Array.isArray(g.tm))G.tmo=[clamp(num(g.tm[0],3)|0,0,3),clamp(num(g.tm[1],3)|0,0,3)];if(g.tu==1||g.tu==2){const m=g.tu==2,n=G.tmo[m?0:1];G.tn=[m?'Timeout':MP.n+' calls timeout',n?n+' left':m?'That was your last one':'That was their last one']}S.run=null;S.loose=null;S.ph='pre';hud();if(G.over)finish();else presnap(nickMsg(g.m))}
const nickMsg=m=>['Safety','Turnover on downs','Overtime. Next score wins'].includes(m)?m:'';
// The other phone decides every tackle, but it hears about yours late. So the moment you reach the runner on your own screen you
// hang on to him right here, and the claim goes out with where you had him. The other phone puts you there and plays on from that
function touch_(){const u=S.u,R=S.run;if(S.ph!='run'||!R||!u||u==R||S.ko&&S.t<.3||u.fall>0||u.stun>0||u.push||MP.lw||performance.now()-(MP.lwt||-9999)<650)return;const dx=u.x-R.x,dy=u.y-R.y,d=hyp(dx,dy);if(d>1.22||!(S.joy||mineNow()||MP.pd))return;
 const n=performance.now(),k=d>.05?Math.min(1,.62/d):1;MP.lwt=n;MP.lw={u,R,ox:dx*k,oy:dy*k,at:n,till:n+Math.min(560,260+2300*(MP.lat||.05))};MP.pd=null;MP.in.tc=[(MP.tcn=(MP.tcn||0)+1),Math.round(dx*20)/20,Math.round(dy*20)/20,ix(u)];ev.push({e:'wrap',x:R.x,y:R.y,me:1});send(1)}
function remoteDefense(pr,dt){ // the ball is ours: their thumb moves one defender
 const i=pr&&pr.in;if(!i||i.v!=G.v)return;const c=CALLS[i.cov]?i.cov:'c3';MP.cov=c;MP.rdy=!!i.rdy;MP.g=i.g=='run'||i.g=='pass'?i.g:'';
 if(Array.isArray(i.j)){const x=num(i.j[0]),y=num(i.j[1]),l=Math.max(1,hyp(x,y));S.joy={x:x/l,y:y/l}}else S.joy=null;
 if(i.to===G.v+1&&S.ph=='dead'&&!S.to2&&toMode()&&toLeft(1)>0&&toPause()){S.to2=1;S.skip=1}
 if(Array.isArray(i.tc)&&num(i.tc[0])>(MP.tcs||0)){MP.tcs=num(i.tc[0]);const d=S.all[i.tc[3]],R=S.run,rx=num(i.tc[1],9),ry=num(i.tc[2],9);if(S.ph=='run'&&R&&d&&d.team&&d!=R&&!d.wr&&!d.gone&&!(d.fall>0)&&!(d.stun>0)&&hyp(rx,ry)<1.4){const far=hyp(d.x-R.x,d.y-R.y);if(far<1.6+9*Math.min(.3,(MP.lat||.05)*2+.06)){d.x=R.x+rx*.8;d.y=R.y+ry*.8;d.push=0;if(d.ol)d.beat=Math.min(d.beat,S.t);S.grace=Math.min(S.grace,-.01)}}}
 if(i.t!==MP.it){MP.it=num(i.t);MP.ita=performance.now()}
 if(i.w>MP.sw){MP.sw=i.w;const d=S.all[i.s];if(d&&d.team&&!d.gone&&S.ph!='pre'&&S.ph!='dead')S.u=d}
 {const p=i.p,d=S.u;if(Array.isArray(p)&&d&&ix(d)==p[0]&&own_(d)&&!d.wr&&!(d.dive>0)&&!(d.ol&&d.hit&&S.t<d.beat)){const a=Math.min(.15,(performance.now()-MP.ita)/1000+(MP.lat||.04)),x=clamp(num(p[1])/20+num(p[3])/10*a,-HX-1,HX+1),y=num(p[2])/20+num(p[4])/10*a;if(hyp(x-d.x,y-d.y)<7){const e=1-Math.exp(-15*dt);d.x+=(x-d.x)*e;d.y+=(y-d.y)*e}}}
 if(i.a>MP.sa){MP.sa=i.a;if(S.ph=='kick'){if(S.kb===undefined)S.kb=S.t}else if(S.ph=='air'&&S.ball&&i.at>0){const b=S.ball,t=b.t;b.t=clamp(num(i.at,t),t-.35,t);action();b.t=t}else if(S.ph!='pre'&&S.ph!='dead'){const h=i.h,d=S.u,R=S.run;if(R&&d&&Array.isArray(h)&&!d.wr&&!(d.fall>0)&&!(d.stun>0)&&!d.push){const x=R.x+num(h[0],99),y=R.y+num(h[1],99);if(hyp(x-d.x,y-d.y)<2.4){d.x=x;d.y=y}}action()}}}
const SAYS=['Nice play','Good game','Got lucky','Too easy','Your turn','Let\'s go'];
function sayUI(){const b=$('emo'),p=$('emp');if(!p.childElementCount)p.innerHTML=SAYS.map((t,i)=>`<button data-sy="${i}">${t}</button>`).join('');b.onclick=()=>{p.hidden=!p.hidden};p.onclick=e=>{const k=e.target.dataset&&e.target.dataset.sy;if(k===undefined||!MP)return;p.hidden=true;if(performance.now()-(MP.sy||0)<1500)return;MP.sy=performance.now();MP.R.presence({rx:[+k,++MP.sn]}).catch(()=>{});sayIt('You',SAYS[k])}}
function sayIt(w,t){const e=$('say');e.textContent=w+': '+t;e.hidden=false;e.style.animation='none';void e.offsetWidth;e.style.animation='';clearTimeout(sayIt.t);sayIt.t=setTimeout(()=>{e.hidden=true},2600)}
// signal chip and messages, a few times a second
function vsHud(pr){const n=performance.now();if(pr&&Array.isArray(pr.rx)&&pr.rx[1]!==MP.rx){if(MP.rx!==undefined||pr.rx[1]>0){const t=SAYS[pr.rx[0]];if(t&&MP.rx!==undefined)sayIt(MP.n,t)}MP.rx=pr.rx[1]}if(pr&&Array.isArray(pr.bx))MP.bx=pr.bx;if(n-(MP.hu_||0)<600)return;MP.hu_=n;const N=MP.R.net?MP.R.net():{ms:MP.lat*1000},ms=Math.round(N.ms),e=$('net');e.hidden=!ms;e.className=MP.lag?'bad':ms<70?'':ms<140?'mid':'bad';e.lastChild.textContent=ms+' ms'}
function vsOff(){$('hike').disabled=false;$('hike').textContent='Hike';for(const k of['net','emo','emp','say','vsm'])$(k).hidden=true}
// the play clock: nobody waits on a phone that was put down. Twenty five seconds to snap, and three plays in a row that nobody
// touched is walking out. A defense that never answers stops being waited for
function mpClock(dt){if(S.ph=='pre'&&!$('pre').hidden){MP.w8=(MP.w8||0)+dt;if(!G.pat){const ok=MP.rdy||MP.w8>(MP.noD?3:12);if(MP.rdy)MP.noD=0;const left=Math.ceil(25-MP.w8);$('hike').disabled=!ok;$('hike').textContent=ok?left<9?'Hike, '+Math.max(0,left):'Hike':'Waiting for their defense';if(ok&&!MP.rdy&&!MP.nd_){MP.nd_=1;MP.noD=1}}
  if(MP.w8>25){MP.w8=G.pat?21:0;if((MP.afk=(MP.afk||0)+(MP.w8a==G.v?0:1))>=3)return mpLeave('You were away, so the game ended.');MP.w8a=G.v;const f=$('fg');if((G.pat||G.down==4)&&!$('four').hidden&&!f.disabled&&!f.hidden)f.click();else $('hike').click()}}
 else if(S.ph=='kick'&&S.k&&S.k.stage=='aim'){MP.wk=(MP.wk||0)+dt;if(MP.wk>15){MP.wk=0;MP.afk=(MP.afk||0)+1;S.k.on=1;S.k.pow=.6;S.k.ang=0;show({});kickGo()}}else{MP.w8=0;MP.wk=0;MP.nd_=0}}
addEventListener('pointerdown',()=>{if(MP)MP.afk=0},true);
// leaving on purpose. In a ranked game the server gives the other player the win
function mpLeave(msg){const on=SU&&SU.on;MP=null;vsOff();if(SU){const R=SU.R;R.presence({lv:1}).catch(()=>{});clearInterval(SU.iv);if(SU.un)SU.un();SU=null;setTimeout(()=>R.leave(),200)}vsBack();home=true;show({});tip('');call('');low();$('bug').hidden=true;$('joy').hidden=true;title();if(on){online();if(msg&&OL)OL.note=msg;OL.key='';olDraw()}}
let quT=0;function mpQuit(){const n=performance.now();if(n-quT<3500){quT=0;return mpLeave('You left. That counts as a loss.')}quT=n;call('Leave this game?',SU&&SU.on?'Tap the arrow again. It counts as a loss':'Tap the arrow again to leave');setTimeout(()=>{if(quT==n)call('')},3300)}
function mpTick(dt){ // true when the play is being run on the other device
 const pr=poll();if(!MP)return true;vsHud(pr);if(pr&&pr.su&&SU&&num(pr.su.g)>SU.g){const f=pr.su.fs;if(Array.isArray(f))G.sc=[num(f[1]),num(f[0])];mpFinish();return true}if(G.poss==0&&performance.now()<(MP.t0||0))return true;if(G.poss==0){remoteDefense(pr,dt);const m=pr&&pr.gm;if(m&&m.g&&num(m.g.v)>G.v){adopt(m.g);return true}
  mpClock(dt);return false}
 const m=pr&&pr.gm;if(m&&m.g){if(num(m.g.v)>G.v){adopt(m.g);return true}if(m.g.v==G.v&&m.s)apply(m,dt)}else glide(dt);
 tip(MP.lag?'Waiting for their connection':'');return true}
function glide(dt){for(const p of S.all){p.x+=p.vx*dt;p.y+=p.vy*dt}}
// Everything here aims at one thing: what you see never jumps. A message says where people were a moment ago. From that the
// game works out where they are now, and bodies, ball and clock flow toward it with their own momentum.
// Before the snap nobody follows the other phone step by step. It only says which formation it is in, and this phone sends every man
// to the one spot he belongs in for that formation and the defense you called. The offense gets a moment to change its mind
// before anyone moves again, and the other phone lines up by the same rules at the snap, so nobody has to shift when the ball moves
function dSet_(fm,go_){const n=performance.now(),k=fm.join();if(k!==MP.fk0){MP.fk0=k;MP.ft=n}if(MP.fv!==G.v){MP.fv=G.v;MP.fa=fm;MP.fkey=''}else if(MP.fa.join()!==k&&(go_||n-MP.ft>=750))MP.fa=fm;
 const key=MP.fa.join()+S.call+G.los;if(key===MP.fkey)return;MP.fkey=key;const[f,r,by,tp,snk,ru]=MP.fa,own=(S.u&&ix(S.u)),P={n:'',k:ru?'Run':'Short',f:FORMS[f]?f:'spread'};if(ru)P.run=r>=0?1:-1;if(by>=0&&by<4)P.by=by|0;if(tp!=='')P.tp=tp=='hb'?'hb':num(tp)|0;if(snk)P.snk=1;
 const keep=S;let N;S=Object.assign({},keep);try{lineup(P,keep.call);N=S.all}finally{S=keep}
 S.all.forEach((p,i)=>{const{ol,...q}=N[i],ph=p.ph;Object.assign(p,q);p.ph=ph;p.nx=p.sx=undefined;if(ol)p.ol=S.all[N.indexOf(ol)]});S.play=ru&&!(by>=0)?PLAYS[0]:PLAY0;if(own>=0)S.u=S.all[own]}
const mineNow=()=>MP.jt&&performance.now()-MP.jt<380,ownD=p=>own_(p)||p&&p==S.u&&mineNow()&&LIVE.includes(S.ph)&&!(p.fall>0)&&!(p.stun>0)&&!p.push;
function apply(m,dt){
 const s=m.s,ph=PHS[s.ph]||'pre',P=s.P;if(!Array.isArray(P)||P.length!=80)return;const fresh=m!=MP.lm;MP.lm=m;G.clock=num(m.g.clock,G.clock);if(fresh){G.los=clamp(num(m.g.los,G.los),1,99);G.first=num(m.g.first,G.first)}
 if(ph!='pre'&&S.ph=='pre'&&!$('pre').hidden){show({dfb:1});call('');MP.in.rdy=1}
 if(ph=='pre'&&s.fm&&S.ph=='pre'&&!s.ko&&!s.k&&!S.k)dSet_(s.fm,s.cd);else if(!!s.bk!=(S.wr[1].role=='rb')&&!s.ko&&!s.k){if(ph=='pre'){lineup(s.bk?PLAYS[0]:PLAY0);MP.hu=-9}else{S.wr[1].role=s.bk?'rb':'wr';S.wr[1].bk=s.bk?1:0}}
 if(s.k&&!S.k){const t=s.k[0]=='punt'?'punt':'fg';kickLine(t);snapRigs();cut();show({dfb:1});call(G.pat?'Extra point':t=='fg'?'Field goal try':'They punt','')}
 // time first: both clocks run on, then lean gently toward the sender's
 MP.age=fresh?0:MP.age+dt;const stall=MP.age>.4,live=ph!='pre'&&ph!='dead';if(!stall){S.t+=dt;S.tt=(S.tt===undefined?S.t:S.tt)+dt;const b=S.ball;if(b&&S.ph=='air'){b.t+=dt;b.tt=(b.tt===undefined?b.t:b.tt)+dt}}
 for(const p of S.all)if(p.nx!==undefined){if(stall){p.nvx*=Math.exp(-7*dt);p.nvy*=Math.exp(-7*dt)}p.nx+=p.nvx*dt;p.ny+=p.nvy*dt}
 if(fresh){
  // line this picture up with the sender's clock: how old it is, whatever the network did to it on the way
  const nw=performance.now(),c=num(s.c),of=nw-c;MP.off=Math.min(MP.off+.4,of);if(!MP.R.net&&Array.isArray(s.rt)&&s.rt[0]){const r=(nw-num(s.rt[0])-num(s.rt[1]))/2000;if(r>=0&&r<1)MP.lat+=(Math.min(r,.12)-MP.lat)*.1}
  const age=live?clamp((of-MP.off)/1000,0,.2)+MP.lat:0,ago=clamp((c-(MP.lc||0))/1000,0,1);MP.lc=c;
  const T1=num(s.t)+age,was=S.ph;S.tt=T1;if(was=='pre'&&live)S.t=Math.max(0,T1-.12);else if(Math.abs(T1-S.t)>.3||ph=='pre')S.t=T1;
  const sp=s.sp;S.sp=Array.isArray(sp)&&live?{rpo:sp[0]==1,fl:sp[0]==2,tp:sp[0]==3?1:undefined,run:sp[0]==1||sp[0]==4?num(sp[1],1)*3:undefined}:null;S.mesh=S.sp&&sp[2]?1:0;S.got=S.sp&&sp[3]?1:0;S.pl=S.sp?num(sp[4]):0;
  S.twr=ph!='pre'&&s.tw?1:0;S.run=S.all[s.r]||null;const u=S.all[s.u];if(s.u!==MP.hu){MP.hu=s.u;if(u)S.u=u}S.rb=s.rb;S.scr=s.sc;S.burst=num(s.bu);S.dir=num(s.d);S.type=THROWS[s.ty]?s.ty:'touch';S.gap=num(s.g,1);S.wrap=s.w?{n:1}:null;
  S.all.forEach((p,i)=>{const vx=num(P[i*4+2])/10,vy=num(P[i*4+3])/10,k=ago>.006&&ago<.16&&live&&p.rvx!==undefined;
   // how he is speeding up or turning, so a cut is carried on and not found out late
   p.nax=k?lerp(p.nax||0,clamp((vx-p.rvx)/ago,-24,24)*.2,.4):0;p.nay=k?lerp(p.nay||0,clamp((vy-p.rvy)/ago,-24,24)*.2,.4):0;p.rvx=vx;p.rvy=vy;
   const a=Math.min(age,.14);p.nx=num(P[i*4])/20+vx*age+p.nax*a*a*.5;p.ny=num(P[i*4+1])/20+vy*age+p.nay*a*a*.5;p.nvx=vx+p.nax*a*.8;p.nvy=vy+p.nay*a*.8;p.fall=p.stun=p.catch=p.arm=p.leap=p.dive=p.push=0});
  if(Array.isArray(s.X))for(const x of s.X){const p=S.all[x[0]];if(p)[p.fall,p.stun,p.catch,p.arm,p.leap,p.dive,p.push]=x.slice(1).map(v=>num(v))}
  if(Array.isArray(s.b)){const b=s.b.map((v,i)=>i<12?num(v):v),o=S.ball,T=b[5]||1,t1=Math.min(T,b[6]+age);
   if(o&&o.x0==b[0]&&o.y0==b[1]&&o.tx==b[3]&&o.ty==b[4]&&S.ph==ph){o.w=S.all[b[11]];o.T=T;o.vz=b[7];o.z0=b[2];if(ph=='air'){o.tt=t1;if(Math.abs(t1-o.t)>.3)o.t=t1}else o.to=[b[8],b[9],b[10]]}
   else S.ball={x0:b[0],y0:b[1],z0:b[2],tx:b[3],ty:b[4],T,t:ph=='air'?Math.max(0,t1-.13):b[6],tt:t1,vz:b[7],x:b[8],y:b[9],z:b[10],w:S.all[b[11]],type:b[12]}}else S.ball=null;
  if(Array.isArray(s.l)){const l=s.l.map(v=>num(v)),o=S.loose;S.loose=o||{x:l[0],y:l[1],z:l[2],t:1};Object.assign(S.loose,{to:[l[0]+l[3]*age,l[1],l[2]],vx:l[3],vz:l[4]})}else S.loose=null;
  if(s.k&&S.k){[,S.k.stage,S.k.t,S.k.pow,S.k.ang,S.k.on]=s.k}
  if(ph=='dead'&&s.e){if(S.ph!='dead')S.dt=0;S.res={...s.e,p:S.all[s.e.p]||null}}S.ph=ph}
 {const e=1-Math.exp(-7*dt);if(S.tt!==undefined)S.t+=(S.tt-S.t)*e;const b=S.ball;
  if(b){if(S.ph=='air'){if(b.tt!==undefined)b.t+=(b.tt-b.t)*e;b.t=Math.min(b.t,b.T+.05);const k=Math.min(1,b.t/b.T);b.x=lerp(b.x0,b.tx,k);b.y=lerp(b.y0,b.ty,k);b.z=b.z0+b.vz*b.t-5.35*b.t*b.t}else if(b.to){const f=1-Math.exp(-20*dt);b.x+=(b.to[0]-b.x)*f;b.y+=(b.to[1]-b.y)*f;b.z+=(b.to[2]-b.z)*f}}
  const l=S.loose;if(l&&l.to){const f=1-Math.exp(-18*dt);l.to[0]+=num(l.vx)*dt;l.x+=(l.to[0]-l.x)*f;l.y+=(l.to[1]-l.y)*f;l.z+=(l.to[2]-l.z)*f}}
 if(S.ph=='dead')S.dt+=dt;if(S.joy&&own_(S.u))MP.jt=performance.now();touch_();{const w=MP.lw;if(w){const n=performance.now();if(S.ph!='run'||S.run!=w.R||S.u!=w.u||n>w.till||w.u.fall>0){MP.lw=null;w.u.sw=4}else{w.u.push=1;if(!S.wrap)S.wrap={n:1,me:1}}}}
 const nw=performance.now(),D=MP.pd;
 const set_=S.ph=='pre'&&s.fm&&!S.k&&!s.ko;if(set_)for(const p of S.all)p.sx=p.ow=undefined;else for(const p of S.all){if(p.nx===undefined)continue;
  // your own tap shows at once; the other phone's version of it catches up later
  if(D&&D.u==p){if(D.k=='leap'){p.leap=Math.max(0,.42-(nw-D.at)/1000)}else if(S.ph=='run'&&nw-D.at<320){p.dive=Math.max(.01,.32-(nw-D.at)/1000);p.fall=0;const e=1-Math.exp(-dt*20);p.vx+=(D.dx*13-p.vx)*e;p.vy+=(D.dy*13-p.vy)*e;p.x+=p.vx*dt;p.y+=p.vy*dt;continue}else if(S.ph=='run'&&!(p.fall>0)){p.fall=.9;p.dive=0}if(nw>D.till||S.u!=p||!LIVE.includes(S.ph))MP.pd=null}
  const W_=MP.lw;if(W_&&W_.u==p){const R=W_.R,e=1-Math.exp(-16*dt);p.x+=R.vx*dt+(R.x+W_.ox-p.x)*e;p.y+=R.vy*dt+(R.y+W_.oy-p.y)*e;p.vx+=(R.vx-p.vx)*e;p.vy+=(R.vy-p.vy)*e;p.ow=nw;p.sx=1;continue}
 const dx=p.nx-p.x,dy=p.ny-p.y,d=hyp(dx,dy);
  if(ownD(p)){const j=S.joy;go(p,p.x+(j?j.x*6:0),p.y+(j?j.y*6:0),j?p.spd*1.06:0,dt,28);if(d>14){p.x=p.nx;p.y=p.ny}else{const e=1-Math.exp(-(.5+Math.max(0,d-3)*.9)*dt);p.x+=dx*e;p.y+=dy*e}p.sw=3.5;p.ow=nw;p.sx=1;continue}
  {const old=p.ow&&nw-p.ow<1200,snap_=(S.ph=='pass'||S.ph=='hand')&&S.t<1&&!S.ko;if(snap_&&d<10)p.sx=1;else if(d>(old?11:5)||p.sx===undefined&&S.ph!='pre'){p.sx=1;p.x=p.nx;p.y=p.ny;p.vx=p.nvx;p.vy=p.nvy;continue}}
  // a spring with just enough damping never overshoots; it is softer right after you let go of your man
  p.sw=Math.min(9,(p.sw||9)+dt*14);const w=S.ph=='dead'?Math.min(8,p.sw):p.sw,ax=w*w*dx+2*w*(p.nvx-p.vx),ay=w*w*dy+2*w*(p.nvy-p.vy),a=hyp(ax,ay),k=a>120?120/a:1;p.vx+=ax*k*dt;p.vy+=ay*k*dt;if(S.t<1.6&&!S.ko&&(S.ph=='pass'||S.ph=='hand')){const v=hyp(p.vx,p.vy);if(v>11){p.vx*=11/v;p.vy*=11/v}}p.x+=p.vx*dt;p.y+=p.vy*dt}
 if(Array.isArray(m.ev))for(const e of m.ev)if(num(e.i)>MP.last){MP.last=e.i;if(e.e=='wrap'&&performance.now()-(MP.lwt||-9999)<900)continue;if(typeof e.e=='string'){const o={...e};if('p'in o)o.p=S.all[o.p]||null;ev.push(o)}}
}
// a tap on Hit or Pick moves your man right away instead of waiting for the message to go there and back
function mpTap(){const u=S.u;if(!MP||!G.poss||!u||u.fall>0||u.stun>0||MP.pd||u.push)return;const at=performance.now(),till=at+700+2000*MP.lat;if(S.ph=='air'&&S.ball&&!(u.leap>0)&&!S.ko)MP.pd={u,k:'leap',at,till};else if(S.ph=='run'&&S.run&&!(u.dive>0)){const R=S.run,dx=R.x+R.vx*.18-u.x,dy=R.y+R.vy*.18-u.y,l=hyp(dx,dy)||1;MP.pd={u,k:'dive',dx:dx/l,dy:dy/l,at,till}}}
function mpFinish(){const w=G.sc[0]>G.sc[1],n=MP.n,bx=vsBox();MP.over=1;send(1);MP=null;vsOff();SU.ser[w?0:1]++;vsBack();SU.play=0;SU.res=1;SU.seen=performance.now();SU.fs=G.sc.slice();if(SU.on)return olOver(w?'You beat '+n:G.sc[0]==G.sc[1]?'Tie game':n+' wins',G.sc.slice(),bx);home=true;show({});tip('');call('');low();$('bug').hidden=true;$('joy').hidden=true;save.vs=save.vs||[0,0];save.vs[w?0:1]++;store();
 sheet(`<h2>${w?'You beat '+n:n+' wins'}</h2><p>Final score <b>${Math.max(...G.sc)} to ${Math.min(...G.sc)}</b>. ${SU.ser[0]+SU.ser[1]>1?SU.ser[0]==SU.ser[1]?`The series is tied ${SU.ser[0]} to ${SU.ser[1]}.`:`${SU.ser[0]>SU.ser[1]?'You lead':n+' leads'} the series ${Math.max(...SU.ser)} to ${Math.min(...SU.ser)}.`:`You are ${save.vs[0]} and ${save.vs[1]} against friends.`}</p>${bx}<p id="rst" role="status"></p><button class="btn gold" id="rm">Rematch</button><button class="btn b" id="hm">Leave</button>`);$('hm').onclick=()=>{audio();suStop();title()};const t1=performance.now();$('rm').onclick=()=>{if(!SU||performance.now()-t1<900)return;audio();Object.assign(SU,{g:SU.g+1,res:0,md:'',cur:'',ok:0,pk:[],dk:-1,flt:'best',sel:-1,qd:-1,at:performance.now(),key:''});suPub();suDraw()}}
