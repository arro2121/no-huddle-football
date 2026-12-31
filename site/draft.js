// The draft room. Three big cards, tap the one you want, and he runs onto your field. Whoever is up sees the best men left for the
// spots he still has open. Tapping an empty spot on the field shows the best three for that spot instead.
const pkOk=a=>Array.isArray(a)?a.filter(v=>Number.isInteger(v)&&v>=0&&v<35).slice(0,7):[];
// whose turn it is follows from the two pick lists alone, so both phones always agree
function draftNow(q){const P=draftPool(SU.id+SU.g),L=[SU.pk,q.pk],ix_=[0,0],T=[[],[]],used={};let k=0,last=null;
 while(k<14){const w=(SNAKE[k]==0)==leadMe()?0:1,v=L[w][ix_[w]];if(v===undefined)break;ix_[w]++;if(used[v]||T[w].some(i=>P[i].s==P[v].s))continue;used[v]=w+1;T[w].push(v);last=[w,v];k++}
 return{k,me:k<14&&(SNAKE[k]==0)==leadMe(),used,T,last}}
const r99=o=>Math.min(99,rate(o));
// three men to choose from: the best at three different open spots, or the best three at one spot
function dThree(P,used,have,s){const L=P.map((p,i)=>i).filter(i=>!used[i]&&!have.has(P[i].s)&&(s===undefined||P[i].s===s)).sort((a,b)=>P[b].o-P[a].o),O=[],seen=new Set();for(const i of L)if(O.length<3&&!seen.has(P[i].s)){seen.add(P[i].s);O.push(i)}for(const i of L)if(O.length<3&&!O.includes(i))O.push(i);return O.sort((a,b)=>P[b].o-P[a].o)}
function best_(D){const P=draftPool(SU.id+SU.g);return dThree(P,D.used,new Set(D.T[0].map(i=>P[i].s)))[0]??-1}
function suPick(i){const q=suPeer();if(!q||q.g!=SU.g)return;const P=draftPool(SU.id+SU.g),D=draftNow(q);if(!D.me||D.used[i]||!P[i]||D.T[0].some(j=>P[j].s==P[i].s))return;SU.pk.push(i);SU.flt='best';buzz(14);suPub();suDraw()}
function cpuPick(D,n){if(D.k>=14||D.me||n-SU.at<1500+D.k*37%700)return;const P=draftPool(SU.id+SU.g),have=new Set(D.T[1].map(i=>P[i].s)),L=P.map((p,i)=>i).filter(i=>!D.used[i]&&!have.has(P[i].s)).sort((a,b)=>P[b].o-P[a].o);SU.on.cpu.su.pk.push(L[Math.random()<SU.on.bot.pick?0:Math.min(1+(Math.random()*2|0),L.length-1)])}
function draftClock(D,left,all){const t=$('tmr'),b=$('tbr');if(t){t.textContent=D.k<14?Math.max(0,left):'';t.parentNode.classList.toggle('low',left<=5)}if(b)b.style.strokeDashoffset=(100*(1-clamp(left/all,0,1))).toFixed(1)}
// ---- pictures ----
const DXY={8:[18,27],7:[50,21],6:[82,27],2:[13,73],5:[38,78],0:[63,78],1:[88,73]};
const dTug=(a,b,c,d,n)=>`<div class="dtg"><span>You<b>${a||'-'}</b></span><i style="--a:${c};--b:${d};--v:${a&&b?clamp(50+(a-b)*4,12,88):50}%"></i><span><b>${b||'-'}</b>${n}</span></div>`;
function draftUI(D,q,N){const P=draftPool(SU.id+SU.g),E=D||{k:0,T:[[],[]],used:{}},k=E.k,tt=suTeams(q),R=[0,1].map(w=>rosOf(E.T[w],P)),ov=R.map(teamOv),C=tt.map(t=>LG[t]),have=new Set(DP.filter(s=>R[0][s]));
 if(k==14)return draftEnd(R,q,N,tt,ov);
 const me=E.me,one=DP.includes(SU.flt)&&!have.has(SU.flt)?SU.flt:undefined,L=dThree(P,E.used,have,one),old=SU.sl||{};SU.sl={};
 const slot=s=>{const p=R[0][s],[x,y]=DXY[s],nw=p&&old[s]==='';SU.sl[s]=p?p.id:'';return`<button class="dsl ${p?'on':''} ${nw?'nw':''} ${one===s?'zft':''}" data-fs="${s}" ${p?'disabled':''} style="left:${x}%;top:${y}%;--c:${C[0][1]};--c2:${C[0][3]}" aria-label="${POS[s][1]}">${p?`${face_(tt[0],p)}<em class="${p.o>=4.4?'hi':''}">${r99(p.o)}</em><b>${sur(p.n)}</b>`:`<strong>${pos_(s)}</strong>`}</button>`};
 const card=i=>{const p=P[i];return`<button class="dcd ${p.o>=4.4?'zst':''}" data-dp="${i}" ${me?'':'disabled'} style="--c:${C[0][1]};--c2:${C[0][3]}"><em>${r99(p.o)}</em>${face_(tt[0],p)}<b>${sur(p.n)}</b><small>${POS[p.s][1]}</small></button>`};
 return`<div class="dR ${me?'my':''}"><div class="dhd"><button class="dlv" id="suX">Leave</button><div role="heading" aria-level="2"><b>${me?'Your pick':'Their pick'}</b><small>${me?`${have.size} of 7 players picked`:N+' is choosing'}</small></div><div class="drg"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.9"/><circle id="tbr" cx="18" cy="18" r="15.9" pathLength="100"/></svg><span id="tmr"></span></div></div>${dTug(ov[0],ov[1],C[0][1],C[1][1],N)}
 <div class="dfd"><svg class="tf" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[14,30,50,70,88].map(y=>`<path class="${y==50?'los':''}" d="M${y/12} ${y}H${100-y/12}"/>`).join('')}</svg>${DP.map(slot).join('')}</div>
 <p class="dif" role="status">${me?one!==undefined?`Best at ${POS[one][1].toLowerCase()}. Tap one`:'Tap the player you want':'You are up soon'}</p><div class="d3">${L.map(card).join('')}</div></div>`}
// both teams side by side, spot by spot
function draftEnd(R,q,N,tt,ov){const g=R.map(gradeOf),w=DP.filter(s=>R[0][s].o>R[1][s].o).length,C=tt.map(t=>LG[t]);
 return`<div class="dE"><div role="heading" aria-level="2" class="dEh">The teams are set</div><div class="dEv">${[0,1].map(i=>`<div style="--c:${C[i][1]};--c2:${C[i][3]}"><svg viewBox="0 0 40 40" aria-hidden="true">${crest(tt[i])}</svg><small>${i?N:'You'}</small><b>${ov[i]}</b><small>Grade ${g[i]}</small></div>`).join('')}</div>${dTug(ov[0],ov[1],C[0][1],C[1][1],N)}<p class="dEw">${w>3?`You are better at ${w} of 7 spots`:`${N} is better at ${7-w} of 7 spots`}</p>
 ${DP.map((s,j)=>{const[a,b]=[R[0][s],R[1][s]],c=(p,t,x,r)=>`<div class="${x?'w':''} ${r?'r':''}" style="--c:${LG[t][1]}">${face_(t,p)}<span><b>${sur(p.n)}</b><small>${abName(p)||SKILL[s][p.k][0]}</small></span><em>${r99(p.o)}</em></div>`;return`<div class="dEm" style="--d:${(.25+j*.13).toFixed(2)}s">${c(a,tt[0],a.o>b.o)}<i>${pos_(s)}</i>${c(b,tt[1],b.o>a.o,1)}</div>`}).join('')}
 <div class="dEb"><button class="btn gold" id="rdy">${SU.ok?`Waiting for ${N}`:q.ok?`${N} is ready. Start the game`:'Start the game'}</button><button class="btn b" id="suX">Leave</button></div></div>`}
// a short announcement when the other side picks. Your own man simply runs onto your field
function dShow(h,ms){const e=$('dan');e.innerHTML=h;e.hidden=false;e.style.animation='none';void e.offsetWidth;e.style.animation='';e.style.animationDuration=ms+'ms';clearTimeout(dShow.t);dShow.t=setTimeout(()=>{e.hidden=true},ms)}
function drafted(D,q,first){const P=draftPool(SU.id+SU.g),tt=suTeams(q),N=SU.n,cs=t=>`--c:${LG[t][1]};--c2:${LG[t][3]}`;
 if(first){const t=D.me?tt[0]:tt[1];return dShow(`<div class="dfl" style="${cs(t)}"><svg class="cr" viewBox="0 0 40 40">${crest(t)}</svg><b>${D.me?'You pick first':N+' picks first'}</b></div>`,1500)}
 if(!D.last||!D.last[0]||D.k==14)return;const p=P[D.last[1]],t=tt[1];dShow(`<div class="dfl" style="${cs(t)}"><small>${N} takes</small><div class="dcf"><div class="bk"><svg viewBox="0 0 40 40">${crest(t)}</svg></div><div class="fr"><em>${r99(p.o)}</em><u>${pos_(p.s)}</u>${face_(t,p)}</div></div><b>${p.n}</b></div>`,1400)}
function draftOn(){document.querySelectorAll('#sheet [data-fs]').forEach(b=>b.onclick=()=>{audio();const s=+b.dataset.fs;SU.flt=SU.flt===s?'best':s;SU.key='';suDraw()})}
