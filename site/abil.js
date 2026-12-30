// Star abilities: the best players in the league do one thing nobody else can. And weather that changes how the game plays.
const ABN={cannon:['Cannon','Deep balls get there sooner'],ice:['Ice cold','Pressure never spoils his aim'],escape:['Escape artist','Faster when he takes off'],
 bull:['Bulldozer','Runs right through tacklers'],cutter:['Ankle breaker','Sharper, longer jukes'],home:['Home run','Finds another gear in the open'],
 jump:['Jump ball','Wins the ball in a crowd'],sep:['Separator','A step faster than his man'],sure:['Sure hands','Hardly ever drops one, in any weather'],
 anchor:['Anchor','Everyone in front of the pocket holds longer'],sacker:['Sack artist','Gets off his block fast'],reader:['Run reader','Moves before the handoff'],blitzer:['Heat seeker','Gets home when he blitzes'],
 shut:['Shutdown','Sticks to his man'],hawk:['Ball hawk','Turns breakups into picks'],hitter:['Hard hitter','Knocks the ball loose'],center:['Center fielder','Covers more grass than anyone']};
const ABP=[['cannon','ice','escape'],['bull','cutter','home'],['jump','sep','sure'],['jump','sep','sure'],['jump','sure','bull'],['anchor'],['sacker','hitter'],['reader','blitzer','hitter'],['shut','hawk'],['center','hitter','hawk']];
const ABMIN=4;
// which one he has never changes. It switches on when he becomes a star
const abKey=p=>{const L=ABP[p.s]||[];return L.length?L[hash_('ab'+(p.id||p.n))%L.length]:''},abOf=p=>!p?'':p.ab!==undefined?p.ab:p.o>=ABMIN&&p.s!==undefined?abKey(p):'';
const abName=p=>{const k=abOf(p);return k?ABN[k][0]:''};
// ratings used to move in jumps of five. Two men with the same stars are now a point or three apart
const rt_=p=>p.r2||clamp(rate(p.o)+(p.o>=5?-(hash_('r'+(p.id||p.n))%4):hash_('r'+(p.id||p.n))%5-2),45,99);
function abTeam(t){ // t 0: your side, 1: theirs
 if(MP)return MP.ros?MP.ros[t]:null;if(G.vr)return G.vr[t];if(MODE=='fr'&&FR&&FR.tm[G.op]){if(t)return FR.tm[G.op].pl;const L=FR.ros;return L.map((p,s)=>G.sb&&G.sb[s]&&FR.bn?FR.bn[s]:p)}return null}
const ABO={0:0,6:2,7:1,8:3,9:4},ABD={1:6,7:7,4:8,9:9};
function abSet(){const o=abTeam(G.poss?1:0),d=abTeam(G.poss?0:1);for(const p of S.all)p.ab='';S.abn=0;if(o){for(const k in ABO)S.all[k].ab=abOf(o[ABO[k]]);S.anc=abOf(o[5])=='anchor'?1:0}else S.anc=0;if(d)for(const k in ABD)S.def[k].ab=abOf(d[ABD[k]]);
 if(MODE=='fr'&&FR&&FR.fo&&FR.fo.o==G.op){const L=G.poss?S.all:S.def,M=G.poss?ABO:ABD;for(const k in M)if(M[k]==FR.fo.s)L[k].ab=''}
 if(S.anc)S.dl.forEach(d=>d.beat+=.32);for(const p of S.all){const a=p.ab;if(a=='sep')p.spd*=1.035;else if(a=='shut')p.spd*=1.045;else if(a=='center')p.spd*=1.06;else if(a=='sacker')p.beat-=.55;else if(a=='blitzer'&&p.rush)p.beat-=.5}}
function abSay(p){if(!p||!p.ab||home||S.abn>1)return;S.abn=(S.abn||0)+1;const n=ABN[p.ab][0];setTimeout(()=>{if(!home)pop(n)},120)}
// ---- weather ----
const wzNow=()=>typeof WX=='undefined'?0:WX==2?2:WX==3?3:WX==6?6:0;
const WZT={2:['Rain','The ball is slippery'],3:['Snow','Cuts are slower'],6:['Fog','Deep balls are harder to catch']};
let wzK='';
function wzChip(){const e=$('wzc'),w=S.wz,v=Math.abs(G.wind||0),blow=v>=8&&WX!=7,on=!home&&S.ph=='pre'&&!RP.on&&$('sheet').hidden&&intro<=0&&(w||blow)&&(G.wzn||0)<4&&!$('call').textContent;if(e.hidden==on){e.hidden=!on;if(!on&&S.ph!='pre')G.wzn=(G.wzn||0)+1}if(!on)return;const k=w+':'+v+':'+G.poss;if(k==wzK)return;wzK=k;const L=[];if(w)L.push(WZT[w]);if(blow)L.push([`Wind ${v} mph ${G.wind<0?'left':'right'}`,'Deep throws drift with it']);e.innerHTML=L.map(([a,b])=>`<span><b>${a}</b>${b}</span>`).join('')}
// ---- tags over the stars before the snap ----
const abE=[];function abTags(){const on=!home&&S.ph=='pre'&&!RP.on&&$('sheet').hidden&&intro<=0&&S.all&&!S.k&&!G.ko&&!G.pat&&!(S.cad>0);let n=0;if(on)for(const p of S.all){if(!p.ab||p.gone||n>4)continue;const i=S.all.indexOf(p),q=rigOf(i);vA.set(q.rx===undefined?p.x:q.rx,2.55,-(q.ry_===undefined?p.y:q.ry_)).project(cam);if(vA.z>1||Math.abs(vA.x)>.94||Math.abs(vA.y)>.9)continue;let e=abE[n];if(!e){e=document.createElement('div');e.className='abt';e.innerHTML=ic('star',13);$('app').append(e);abE.push(e)}n++;e.hidden=false;const us_=(p.team==0)==(G.poss==0);if(e.u!==us_){e.u=us_;e.style.color=us_?'#7fe9ff':'#ff7a66'}e.style.transform=`translate(${((vA.x*.5+.5)*innerWidth).toFixed(1)}px,${((.5-vA.y*.5)*innerHeight).toFixed(1)}px) translate(-50%,-100%)`}for(let i=n;i<abE.length;i++)if(!abE[i].hidden)abE[i].hidden=true}
