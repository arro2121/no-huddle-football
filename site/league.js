let LVK='pro';
// Pro Football League: 32 teams, two conferences, eight divisions.
// [nickname, colour, city, second colour, stadium, what stands behind it, uniform: helmet, pants, stripes]
const LG=[
 ["Stampede", "#1f4f9e", "Buffalo", "#c8303a", "open", "hills", "210"],
 ["Barracudas", "#0f7f86", "Miami", "#e8772e", "open", "coast", "210"],
 ["Minutemen", "#2a3a63", "New England", "#b52b38", "open", "hills", "030"],
 ["Aviators", "#17603f", "New York", "#e6e9ec", "bowl", "city", "111"],
 ["Blackbirds", "#4a2f86", "Baltimore", "#c9a23a", "open", "city", "330"],
 ["Tigers", "#b5541a", "Cincinnati", "#17181b", "open", "city", "131"],
 ["Hounds", "#6b3d20", "Cleveland", "#d9641e", "open", "coast", "411"],
 ["Ironmen", "#2b2c30", "Pittsburgh", "#e0b020", "open", "city", "321"],
 ["Lawmen", "#22345c", "Houston", "#b3263a", "dome", "city", "112"],
 ["Stallions", "#2c62a8", "Indianapolis", "#e6e9ec", "dome", "city", "210"],
 ["Leopards", "#0d6a70", "Jacksonville", "#c79a2e", "park", "coast", "321"],
 ["Spartans", "#3a6f9e", "Tennessee", "#c23340", "open", "city", "212"],
 ["Mustangs", "#c0521c", "Denver", "#21345e", "open", "peaks", "411"],
 ["Captains", "#b3202c", "Kansas City", "#e2a72e", "open", "hills", "110"],
 ["Marauders", "#3c4148", "Las Vegas", "#b9bec6", "dome", "desert", "002"],
 ["Surge", "#1b73a6", "Los Angeles", "#f0bf2f", "open", "city", "220"],
 ["Wranglers", "#33507c", "Dallas", "#aeb6c0", "dome", "city", "000"],
 ["Goliaths", "#28489c", "New York", "#b3202c", "open", "city", "101"],
 ["Talons", "#14595a", "Philadelphia", "#aab1b8", "open", "city", "112"],
 ["Admirals", "#6e1f35", "Washington", "#d9a32e", "bowl", "city", "121"],
 ["Kodiaks", "#24304f", "Chicago", "#cc5a22", "park", "city", "110"],
 ["Pumas", "#2f78ad", "Detroit", "#aeb6bd", "dome", "city", "001"],
 ["Lumberjacks", "#2f5a34", "Green Bay", "#e0aa28", "park", "hills", "421"],
 ["Norsemen", "#5a3192", "Minnesota", "#edb82c", "dome", "city", "111"],
 ["Firebirds", "#8f2430", "Atlanta", "#17181b", "dome", "city", "332"],
 ["Wildcats", "#1c6f9c", "Carolina", "#17181b", "open", "city", "300"],
 ["Knights", "#7a6a45", "New Orleans", "#17181b", "dome", "city", "431"],
 ["Corsairs", "#a83a24", "Tampa Bay", "#5b544b", "open", "coast", "022"],
 ["Redtails", "#96233f", "Arizona", "#e8e2d6", "open", "desert", "210"],
 ["Bighorns", "#3350b0", "Los Angeles", "#e8bd30", "open", "hills", "121"],
 ["Prospectors", "#a32a2a", "San Francisco", "#c49a4a", "open", "coast", "421"],
 ["Ospreys", "#27566b", "Seattle", "#74b843", "open", "peaks", "142"]];
const TEAMS=LG,CONF=['American','National'],DIVN=['East','North','South','West'],LEAGUE='Pro Football League',BOWL='Grand Bowl';
let HT=13;
const shade=(c,k)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('');
const us=(k=1)=>shade(LG[HT][1],k),uN=()=>LG[HT][0],UN=()=>uN().toUpperCase(),full=i=>LG[i][2]+' '+LG[i][0];

const us2=(k=1)=>shade(LG[HT][3],k),byN=n=>LG.findIndex(t=>t[0]==n),lum_=c=>[1,3,5].reduce((a,i,k)=>a+parseInt(c.slice(i,i+2),16)*[.3,.59,.11][k],0);
// a team badge: shield in the team colour, trim in the second colour, white emblem
const crest=(k,c,h)=>{const i=typeof k=='number'?k:byN(k),t=LG[i];if(t&&typeof cuX=='function'&&cuX(i))return crestX(i,c);const d=t&&lum_(t[3])<70?'#dfe3e8':t?t[3]:'#dfe3e8';return`<path d="M20 1.500C26 4 32 5 37.500 5C38 20 34 32 20 39C6 32 2 20 2.500 5C8 5 14 4 20 1.500z" fill="#f4f6f8"/><path d="M20 4C26 6 31 7 35.500 7.200C35.500 20 32 30.500 20 36.700C8 30.500 4.500 20 4.500 7.200C9 7 14 6 20 4z" fill="${d}"/><path d="M20 6C25.500 8 30 8.800 33.700 9C33.500 20 30.500 29.500 20 34.900C9.500 29.500 6.500 20 6.300 9C10 8.800 14.500 8 20 6z" fill="${c||t[1]}"/>`+(t?`<path transform="translate(9.700 9.400) scale(.0402)" d="${EMB[i]}" fill="#fff"/>`:`<text x="20" y="27" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${String(k)[0]}</text>`)};

// Big moments: short situations to win. Stars are the hardest setting you have beaten each one on.
const MOM=[
 {n:'Game winner',d:'Down 2, four seconds left. Make the 49 yard kick.',i:'ball',f:19,lv:4,g:{sc:[20,22],clock:4,poss:0,los:68,first:78,down:4,wind:8,wx:0}},
 {n:'Last chance',d:'Down 4 with 0:45 left. Only a touchdown will do.',i:'up',f:3,lv:4,g:{sc:[17,21],clock:45,poss:0,los:45,first:55,wind:3,wx:5}},
 {n:'Goal line stand',d:'Up 4. They have the ball on your 4 yard line.',i:'gym',f:22,lv:4,g:{sc:[21,17],clock:38,poss:1,los:96,first:100,wind:-4,wx:6}},
 {n:'Take it back',d:'Down 2, 0:30 left. Return the kickoff and find a way.',i:'fire',f:1,lv:4,g:{sc:[24,26],clock:30,poss:0,ko:1,wind:0,wx:4}},
 {n:'One stop',d:'Up 1 with 0:55 left. They are nearly in field goal range.',i:'helm',f:7,lv:5,g:{sc:[14,13],clock:55,poss:1,los:46,first:56,wind:6,wx:2}},
 {n:'Snow game',d:'Tied with 1:10 left in the snow. Win it.',i:'snow',f:20,lv:5,g:{sc:[10,10],clock:70,poss:0,los:30,first:40,wind:-9,wx:3}},
 {n:'Fourth and 12',d:'Down 5, 0:25 left. One play to stay alive.',i:'cap',f:4,lv:5,g:{sc:[23,28],clock:25,poss:0,los:62,first:74,down:4,wind:2,wx:0}},
 {n:'Backed up',d:'Down 1, 1:20 left, on your own 3 yard line.',i:'stad',f:14,lv:6,g:{sc:[19,20],clock:80,poss:0,los:3,first:13,wind:5,wx:2}},
 {n:'Get it back',d:'Down 3 and they have the ball. Take it away, then score.',i:'team',f:16,lv:6,long:1,g:{sc:[17,20],clock:60,poss:1,los:32,first:42,wind:0,wx:1}},
 {n:'Onside miracle',d:'Down 3, 0:35 left. Kick it short and recover it.',i:'mkt',f:31,lv:6,long:1,g:{sc:[21,24],clock:35,poss:1,los:35,first:45,ko:1,wind:-3,wx:5}},
 {n:'One throw',d:'Down 6, 0:16 left, midfield, fog. Throw it deep.',i:'fog',f:30,lv:6,g:{sc:[20,26],clock:16,poss:0,los:52,first:62,wind:0,wx:6}},
 {n:'Down ten',d:'Down 10 with 1:45 left. You need two scores.',i:'tab',f:23,lv:7,long:1,g:{sc:[14,24],clock:105,poss:0,los:35,first:45,wind:4,wx:0}}];
// one bonus goal a game in the season
const GOALS=[['Throw 2 touchdown passes',(t,G)=>(t.pt||0)>1],['Run for 50 yards',t=>(t.ry||0)>=50],['Get 2 sacks',(t,G)=>G.st.sack>1],['Intercept a pass',(t,G)=>G.st.int>0],['Score 24 points',(t,G)=>G.sc[0]>23],['Land 3 big hits',(t,G)=>(G.st.hit||0)>2],['Gain 150 yards',(t,G)=>G.st.yd>=150],['Break a 30 yard play',(t,G)=>(G.st.lg||0)>29],['Complete 8 passes',t=>(t.pc||0)>7],['Hold them to 10 or fewer',(t,G)=>G.sc[1]<11,1]];

// ---------- Levels: 320 short situations, ten in each of the 32 stadiums, each with three stars ----------
const PLACE=[[13,'Kansas City',4],[1,'Miami',1],[12,'Denver',3],[16,'Dallas',7],[3,'New York',0],[28,'Arizona',5]],BOSS=[4,5,1,2,7,0,6,11,9,8,10,3];
{const used=PLACE.map(p=>p[0]),names=PLACE.map(p=>p[1]);[22,18,9,5,26,31,17,0,8,14,20,27,4,23,29,2,24,11,7,21,30,10,15,6,25,19].forEach((t,k)=>{if(used.includes(t))throw t;const c=LG[t][2],n=names.includes(c)?c+' '+LG[t][0]:c;names.push(c);PLACE.push([t,n,LG[t][4]=='dome'?7:[4,2,5,3,0,1,6][k%7]])})}
const LT={run:[[84,2],[82,4],[80,5],[78,6],[76,7],[74,8]],p1:[[84,3],[80,5],[78,6],[74,7],[70,8],[66,9]],p2:[[80,4],[76,6],[70,7],[66,8],[60,9],[54,10]],fg:[[30,0],[36,5],[41,-8],[46,10],[50,-12],[54,14]],st:[[70,16,1],[68,14,2],[66,13,2],[64,12,2],[62,11,3],[60,10,3]],ret:[[45,4],[50,6],[60,7],[100,4],[100,5],[100,6]],dr:[[72,6],[66,7],[60,8],[54,9],[48,10],[40,10]]};
const LRUN=['Sweep right','Off tackle left','Draw','Toss right','Inside run','Sweep left','Off tackle right','QB draw','Toss left','Dive'],LP1=['Smash','Bunch flat','Curls','Sail','Dagger','Levels'],LP2=['Four verts','Post corner','Fake post','Switch verts','Double move','Fake deep cross'];
// what level i asks for; h is how good the other team is, 0 to 1
const TUNE={0:[2,0],6:[8,-3],10:[2,-1],16:[8,-4],26:[6,-3],28:[6,-3],30:[2,-1],36:[2,-1],40:[4,-1],46:[8,-5],48:[10,-5],50:[6,-3],56:[8,-3],1:[0,-1],5:[-5,-1],7:[4,-1],11:[6,-2],15:[-15,-2],17:[4,0],21:[4,-2],25:[-15,-3],27:[8,-1],31:[2,-1],35:[0,-2],37:[4,-1],41:[4,-2],45:[0,-2],47:[4,-1],51:[6,-3],55:[0,-3],57:[12,-3],60:[10,-4],62:[-1,0],70:[10,-2],76:[3,-2],61:[2,0],63:[0,-2],65:[6,-4],71:[3,-2],77:[0,-2],81:[6,-5],83:[-2,0],87:[2,0],91:[9,-2],103:[10,-3],107:[0,-1],111:[6,-4],113:[-1,0],86:[3,-1],88:[3,-1],92:[10,-3],96:[55,-3],98:[0,-1],100:[6,-4],108:[6,-2],112:[3,-2],126:[3,-3],132:[50,-4],136:[-2,0],138:[9,-4],140:[15,-4],142:[5,-4],150:[6,-2],152:[0,-2],156:[3,-2],158:[5,-2],160:[6,-4],162:[10,-3],168:[3,-2],170:[3,-2],178:[0,-1],182:[0,-1],186:[10,-4],188:[6,-4],190:[2,0],196:[3,-3],198:[0,-1],200:[15,-4],212:[8,-2],218:[0,-1],220:[6,-3],230:[0,-1],232:[3,-2],236:[5,-2],242:[5,-2],256:[6,-2],272:[0,-2],280:[0,-2],290:[0,-1],292:[3,-1],298:[10,-2],302:[5,-1],308:[0,-1],312:[5,-1],117:[55,-4],123:[15,-4],125:[3,-1],131:[3,-3],133:[45,-4],135:[0,-1],141:[12,-5],143:[3,-2],145:[0,-1],155:[3,-2],163:[0,-2],167:[3,-2],181:[10,-5],185:[3,-2],197:[3,-1],203:[5,-1],205:[9,-2],207:[3,-1],211:[6,-3],227:[0,-1],233:[0,-2],241:[15,-3],255:[5,-1],257:[0,-1],265:[0,-2],267:[5,-2],273:[0,-1],295:[0,-1],311:[0,-1]}; // yards and defenders, balanced by playing every level many times
// from level 61 on every stadium deals its own mix; the same number always gives the same level
function lrng(n){let a=(n*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lvMixes={};function lvMix(c){if(lvMixes[c])return lvMixes[c];const R=lrng(c*131+7),X=['gl','gain','pr','take'],a=['run','pass','deep','fg','def','ret','drive'];for(let k=X.length-1;k>0;k--){const j=R()*(k+1)|0;[X[k],X[j]]=[X[j],X[k]]}a[R()*7|0]=X[0];a.push(X[1]);for(let k=7;k>0;k--){const j=R()*(k+1)|0;[a[k],a[j]]=[a[j],a[k]]}return lvMixes[c]=a}
function level2(i){const c=i/10|0,k=i%10,q=(i-60)/259,R=lrng(i*17+3),rr=(a,b)=>a+(b-a)*R(),ri=(a,b)=>Math.round(rr(a,b)),pick=a=>a[R()*a.length|0],sg=R()<.5?-1:1,V=PLACE[c],H=Math.max(0,q*1.12-.12),h=Math.max(.2,Math.min(1,.36+q*.72+(k/9-.5)*.10)),dome=V[2]==7,tu=TUNE[i]||[0,0],P=n=>PLAYS.findIndex(p=>p.n==n);
 let f=(V[0]+1+(R()*30|0))%32;const b={i,c,h,ven:V[0],f,wind:0,wx:dome?7:k<4?V[2]:k<7?[4,0,1,5][R()*4|0]:V[2]};
 if(k%5==4)return{...b,...boss2(i,c,k,R),t:'boss',ld:c<13?1:2};
 if(c>15)b.ld=2;
 const t=lvMix(c)[k>4?k-1:k],y=(L,a)=>L+(100-L)*a,run=['Inside run','Sweep left','Sweep right','Draw','Dive','Off tackle left','Off tackle right','Toss left','Toss right','QB draw'],sh=['Slants','Mesh','Quick outs','Stick','Screen','Angle','Bunch flat','Smash','Dagger','Sail','Curls','Levels','Fake cross','Fake flood'],dp=['Four verts','Post corner','Double move','Switch verts','Fake post','Fake deep cross'];
 const nd=n=>Math.max(1,Math.min(10,Math.round(n+tu[1]+H*(t=='gain'||t=='drive'||t=='ret'||t=='pr'?4:2.6))));
 if(t=='run'||t=='pass'||t=='deep'){const n=pick(t=='run'?run:t=='pass'?sh:dp),L=Math.round(Math.min(90,(t=='deep'?ri(56,72):ri(72,84))+tu[0])-H*5),s=/left/.test(n)?-1:/right/.test(n)?1:sg;return{...b,t:'off',L,nd:nd(ri(4,7)),play:P(n),plays:1,goal:'Score a touchdown',sub:n,mk:[[s*rr(3,8),y(L,rr(.36,.5))],[-s*rr(1,7),y(L,rr(.72,.86))]]}}
 if(t=='gain'){const L=ri(25,60),g=Math.round(Math.max(6,ri(12,22)-tu[0])+H*9);return{...b,t:'off',L,to:L+g,first:L+g,nd:nd(ri(7,10)),play:P(pick([...sh,...sh,...run])),plays:1,goal:`Gain ${g} yards`,sub:'One play',mk:[[sg*rr(2,8),L+g*rr(.5,.7)],[-sg*rr(1,7),L+g*rr(.98,1.25)]]}}
 if(t=='gl'){const L=Math.min(98,ri(93,96)+(tu[0]>>1));return{...b,t:'off',L,nd:nd(10),plays:H>.45?1:2,goal:'Punch it in',sub:H>.45?'One play':'Two plays',mk:[[sg*rr(4,9),L+1.5],[-sg*rr(2,6),98.6]]}}
 if(t=='drive'){const L=Math.round(Math.min(86,ri(48,64)+tu[0])-H*18);return{...b,t:'off',L,nd:nd(ri(8,10)),plays:3,goal:'Score a touchdown',sub:'Three plays',mk:[[sg*rr(3,8),y(L,rr(.35,.45))],[-sg*rr(2,7),y(L,rr(.7,.8))]]}}
 if(t=='fg'){const d=ri(38+q*15,50+q*10),w=Math.round(rr(4+q*8,10+q*14))*sg;return{...b,t:'fg',L:117-d,wind:dome?0:w,plays:1,goal:`Make the ${d} yard kick`,sub:dome?'No wind':Math.abs(w)+' mph wind'}}
 if(t=='def'){const g=R()<.35,n=ri(2,3)+(H>.55?1:0),L=g?ri(89,94):ri(45,72);return{...b,t:'def',L,first:g?100:L+Math.max(5,Math.round(ri(10,14)+tu[0]-H*5)),plays:n,goal:g?'Keep them out of the end zone':'Stop them short of the yellow line',sub:n+' plays'}}
 if(t=='take'){const L=ri(45,66),n=Math.max(1,Math.round(4+tu[0]-H*2.6));return{...b,t:'take',L,first:100,plays:n,goal:'Force a sack or a turnover',sub:n==1?'One play':n+' plays'}}
 const pr=t=='pr',T0=Math.max(30,(R()<.4?100:ri(9,13)*5)-tu[0]),T=H>.6&&T0>49?100:Math.min(100,Math.round((T0+H*14)/5)*5);return{...b,t:'ret',pr:pr?[rr(-8,8),ri(16,26)]:0,L:6,to:T,nd:Math.min(T==100?5:10,nd(T==100?4:7)),plays:1,goal:T==100?'Return it for a touchdown':T==50?'Return it to midfield':`Return it past the ${T>50?'other ':''}${T>50?100-T:T}`,sub:pr?'Punt return':'Kick return',mk:pr?[[sg*rr(4,9),34],[-sg*rr(3,8),Math.min(50,T-1)]]:[[sg*rr(4,9),ri(18,24)],[-sg*rr(3,8),Math.min(46,T-2)]]}}
// end-of-game situations for the trophy levels
function boss2(i,c,k,R){const ri=(a,b)=>Math.round(a+(b-a)*R()),q=(i-60)/259,lv=3+q*7,A=ri(10,31),city=PLACE[c][1],mm=t=>(t/60|0)+':'+String(t%60).padStart(2,'0'),wx=undefined,w=ri(-9,9),T=['td','fg3','hold','stand','tie','two','back','kick','onside','kr'],t=T[((c*2+(k>5?1:0))*7+3)%10],G_=(sc,clock,poss,los,x={})=>({sc,clock,poss,los,first:Math.min(100,los+10),wind:w,...x});
 const tm=1-q*.30;const D={td:()=>{const d=ri(4,6),s=Math.round(ri(50,85)*tm),L=ri(30,50);return['Last chance',`Down ${d} with ${mm(s)} left. You need a touchdown.`,G_([A,A+d],s,0,L)]},fg3:()=>{const d=ri(1,2),s=Math.round(ri(30,55)*tm),L=ri(25,42);return['Into range',`Down ${d} with ${mm(s)} left. A field goal wins it.`,G_([A,A+d],s,0,L)]},hold:()=>{const d=ri(1,3),s=Math.round(ri(40,65)*(2-tm)),L=ri(38,50);return['Hold on',`Up ${d} with ${mm(s)} left. Keep them from scoring.`,G_([A+d,A],s,1,L)]},stand:()=>{const d=ri(4,6),L=ri(92,96);return['Goal line stand',`Up ${d}. They have the ball on your ${100-L} yard line.`,G_([A+d,A],ri(25,40),1,L,{first:100})]},tie:()=>{const s=Math.round(ri(60,85)*tm),L=ri(20,35);return['All square',`Tied with ${mm(s)} left. Win it here.`,G_([A,A],s,0,L)]},two:()=>{const d=ri(9,11),s=Math.round(ri(110,130)*tm),L=ri(35,48);return['Two scores',`Down ${d} with ${mm(s)} left. You need two scores.`,G_([A,A+d],s,0,L),1]},back:()=>{const d=ri(1,3),s=Math.round(ri(75,95)*tm),L=ri(25,38);return['Get it back',`Down ${d} and they have the ball. Take it away, then score.`,G_([A,A+d],s,1,L),1]},kick:()=>{const d=ri(1,2),y=ri(44+q*8,51+q*8);return['For the win',`Down ${d}, four seconds left. Make the ${y} yard kick.`,G_([A,A+d],4,0,117-y,{down:4,first:Math.min(100,130-y)})]},onside:()=>{const d=ri(1,3),s=Math.round(ri(40,55)*tm);return['Kick it short',`Down ${d} with ${mm(s)} left. Win back the onside kick.`,G_([A,A+d],s,1,35,{ko:1}),1]},kr:()=>{const d=ri(1,2),s=Math.round(ri(35,50)*tm);return['Bring it back',`Down ${d} with ${mm(s)} left. Return the kick and get in range.`,G_([A,A+d],s,0,30,{ko:1})]}}[t]();
 return{mo:{n:D[0],d:D[1],lv,long:D[3]||0,g:D[2]},goal:D[0],sub:D[1],kind:t}}
function level(i){if(i>59)return level2(i);const c=i/10|0,k=i%10,h=.02+i/59*.5,V=PLACE[c],P=n=>PLAYS.findIndex(p=>p.n==n),wx=k%5==4?undefined:k%3==1&&c!=3&&c!=2?[4,0,3,7,2,1][c]:V[2],b={i,c,h,ven:V[0],wx,wind:0,f:(V[0]+3+k*5)%32};
 const tu=TUNE[i]||[0,0],td=(L,n,p,mk)=>({...b,t:'off',L,nd:n,play:P(p),plays:1,goal:'Score a touchdown',sub:'One play',mk});const y=(L,a)=>L+(100-L)*a;
 if(k==0||k==8&&c%2==0){const q=LT.run[c],j=k?c/2+6:c,R=LRUN[j],sg=/left/.test(R)?-1:1,L=q[0]-(k?2:0)+tu[0];return td(L,q[1]+(k?1:0)+tu[1],R,[[sg*7,y(L,.36)],[-sg*(1+c),y(L,.72)]])}
 if(k==1){const q=[LT.p1[c][0]+tu[0],LT.p1[c][1]+tu[1]];return td(q[0],q[1],LP1[c],[[c%2?-6:6,y(q[0],.55)],[c%2?5:-5,y(q[0],.84)]])}
 if(k==6){const q=[LT.p2[c][0]+tu[0],LT.p2[c][1]+tu[1]];return td(q[0],q[1],LP2[c],[[c%2?8:-8,y(q[0],.58)],[c%2?-3:3,y(q[0],.86)]])}
 if(k==2){const q=LT.fg[c];return{...b,t:'fg',L:117-q[0],wind:q[1],plays:1,goal:`Make the ${q[0]} yard kick`,sub:q[1]?Math.abs(q[1])+' mph wind':'No wind'}}
 if(k==3||k==8){const g=k==8,q=g?[[0],[92,8,2],[0],[90,10,3],[0],[88,12,4]][c]:LT.st[c];return{...b,t:'def',L:q[0],first:q[0]+q[1]+(g?0:tu[0]),plays:q[2],goal:g?'Keep them out of the end zone':'Stop them short of the yellow line',sub:q[2]==1?'One play':q[2]+' plays'}}
 if(k==5){const q=LT.ret[c],T=q[0]+tu[0];return{...b,t:'ret',L:6,to:T,nd:q[1]+tu[1],plays:1,goal:T==100?'Return it for a touchdown':`Return it past the ${T>50?'other ':''}${T>50?100-T:T}`,sub:'Kick return',mk:[[-7,20],[6,T==100?46:33]]}}
 if(k==7){const q=LT.dr[c],L=q[0]+tu[0];return{...b,t:'off',L,nd:q[1]+tu[1],plays:3,goal:'Score a touchdown',sub:'Three plays',mk:[[c%2?-7:7,y(L,.4)],[c%2?6:-6,y(L,.75)]]}}
 const m=BOSS[c*2+(k==9?1:0)];return{...b,t:'boss',m,f:MOM[m].f,goal:MOM[m].n,sub:MOM[m].d,ld:c<3?0:1}}
const NLEV=320;
const starGoals=l=>l.t=='off'||l.t=='ret'?[l.goal,'Run through the first star','Run through the second star']:l.t=='take'?[l.goal,'Do it within two plays','Do it on the first play']:l.t=='fg'?[l.goal,'Put it inside the middle half','Split it right down the middle']:l.t=='def'?[l.goal,`Give up ${l.plays*4} yards or fewer`,'Force a loss, sack or turnover']:['Win it','Win within three tries','Win on the first try'];
