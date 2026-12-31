// Football simulation. No drawing in here. Units are yards and seconds.
// y always runs the way the offense is going, 0 to 100, whoever has the ball.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),hyp=Math.hypot,lerp=(a,b,t)=>a+(b-a)*t;
const DH=[0,.22,.45],EDGE=[0,1,1.7]; // how much a tougher setting tightens coverage and sharpens the rival offense
const HX=20,X0=[-12.6,-7.4,7.4,12.6];
// where the four receivers line up: [across, behind the line]. The second one is the back when he sits behind the quarterback.
const FORMS={spread:{n:'Spread',p:[[-12.6,.8],[-7.4,1.6],[7.4,1.6],[12.6,.8]]},trips:{n:'Trips',p:[[-12.6,.8],[4.9,1.7],[8.6,1.7],[12.6,.8]]},ace:{n:'Singleback',p:[[-12.6,.8],[-1.9,5.3],[4.9,.9],[12.6,.8]]},gun:{n:'Shotgun',p:[[-12.6,.8],[-1.9,5.3],[7.4,1.6],[12.6,.8]]},bunch:{n:'Bunch',p:[[-12.6,.8],[6.1,2.1],[7.6,.8],[9.1,2.3]]},left:{n:'Trips left',p:[[-12.6,.8],[-8.6,1.7],[-4.9,1.7],[12.6,.8]]},tight:{n:'Tight',p:[[-6.2,.9],[-1.9,5.3],[4.9,.9],[7.4,1.7]]},stack:{n:'Stack',p:[[-9.6,.8],[-9.6,2.5],[9.6,2.5],[9.6,.8]]}};
const PLAYS=[ // each route is [yards outward, yards downfield]; pa fakes a run first, qbd is a designed quarterback run
 {n:'Inside run',k:'Run',f:'ace',run:1.2},{n:'Sweep left',k:'Run',f:'gun',run:-9},{n:'Sweep right',k:'Run',f:'gun',run:9},{n:'Draw',k:'Run',f:'gun',run:-1.4,draw:1},
 {n:'Dive',k:'Run',f:'tight',run:0},{n:'Off tackle left',k:'Run',f:'ace',run:-4.6},{n:'Off tackle right',k:'Run',f:'ace',run:4.6},{n:'Toss left',k:'Run',f:'tight',run:-11},{n:'Toss right',k:'Run',f:'tight',run:11},{n:'QB draw',k:'Run',f:'trips',qbd:1},
 {n:'Slants',k:'Short',f:'spread',r:[[[0,3],[-14,13]],[[0,3],[-12,10]],[[0,1],[9,4]],[[0,3],[-14,13]]]},
 {n:'Mesh',k:'Short',f:'spread',r:[[[0,12],[-1,10]],[[0,2],[-20,6]],[[0,3],[-20,7]],[[0,14],[-10,26]]]},
 {n:'Quick outs',k:'Short',f:'stack',r:[[[0,18],[0,34]],[[0,6],[9,7]],[[0,6],[9,7]],[[0,18],[0,34]]]},
 {n:'Stick',k:'Short',f:'trips',r:[[[0,20],[0,40]],[[0,6],[1,5]],[[0,1],[9,4]],[[0,20],[0,40]]]},
 {n:'Screen',k:'Short',f:'gun',r:[[[0,16],[0,34]],[[4,-3],[7,-1],[7,14]],[[0,14],[-8,24]],[[0,16],[0,34]]]},
 {n:'Angle',k:'Short',f:'gun',r:[[[0,14],[-14,16]],[[4,1],[-6,9]],[[0,16],[0,34]],[[0,6],[-1,5]]]},
 {n:'Bunch flat',k:'Short',f:'bunch',r:[[[0,4],[-14,14]],[[0,1],[10,4]],[[0,8],[7,18]],[[0,5],[-14,8]]]},
 {n:'Smash',k:'Medium',f:'spread',r:[[[0,6],[-1,5]],[[0,10],[10,21]],[[0,10],[10,21]],[[0,6],[-1,5]]]},
 {n:'Dagger',k:'Medium',f:'spread',r:[[[0,14],[-18,15]],[[0,20],[0,40]],[[0,4],[-14,6]],[[0,12],[1,10]]]},
 {n:'Sail',k:'Medium',f:'trips',r:[[[0,14],[-12,28]],[[0,2],[10,5]],[[0,11],[9,14]],[[0,20],[0,40]]]},
 {n:'Curls',k:'Medium',f:'stack',r:[[[0,14],[3,11]],[[0,9],[-10,10]],[[0,16],[-6,30]],[[0,14],[3,11]]]},
 {n:'Levels',k:'Medium',f:'left',r:[[[0,4],[-16,6]],[[0,10],[-16,12]],[[0,16],[-10,28]],[[0,12],[-1,10]]]},
 {n:'Fake cross',k:'Medium',f:'ace',pa:1,r:[[[0,15],[-18,17]],[[3,-2],[8,2]],[[0,8],[-18,11]],[[0,18],[0,38]]]},
 {n:'Fake flood',k:'Medium',f:'tight',pa:1,r:[[[0,9],[-22,13]],[[3,-1],[9,3]],[[0,10],[9,14]],[[0,18],[3,38]]]},
 {n:'Four verts',k:'Deep',f:'spread',r:[[[0,20],[0,45]],[[0,12],[-1,45]],[[0,12],[1,45]],[[0,20],[0,45]]]},
 {n:'Post corner',k:'Deep',f:'spread',r:[[[0,13],[-13,36]],[[0,12],[11,26]],[[0,5],[-10,7]],[[0,13],[-13,36]]]},
 {n:'Double move',k:'Deep',f:'trips',r:[[[0,8],[-3,9],[0,40]],[[0,4],[-10,6]],[[0,12],[-3,34]],[[0,8],[3,8],[2,40]]]},
 {n:'Switch verts',k:'Deep',f:'stack',r:[[[-3,7],[-5,42]],[[4,8],[4,42]],[[4,8],[4,42]],[[-3,7],[-5,42]]]},
 {n:'Fake post',k:'Deep',f:'ace',pa:1,r:[[[0,14],[-11,38]],[[3,-2],[8,2]],[[0,10],[-16,14]],[[0,20],[0,45]]]},
 {n:'Fake deep cross',k:'Deep',f:'tight',pa:1,r:[[[0,10],[-24,26]],[[3,-1],[9,3]],[[0,14],[-3,40]],[[0,12],[10,28]]]},
 {n:'Counter left',k:'Run',f:'ace',run:-3},{n:'Counter right',k:'Run',f:'ace',run:3},{n:'Stretch left',k:'Run',f:'gun',run:-5.5},{n:'Stretch right',k:'Run',f:'gun',run:5.5},
 {n:'Drive',k:'Short',f:'trips',r:[[[0,12],[-13,13]],[[0,2],[-18,4]],[[0,10],[-12,11]],[[0,16],[0,34]]]},
 {n:'Hitches',k:'Short',f:'spread',r:[[[0,7],[-1,6]],[[0,7],[1,6]],[[0,7],[1,6]],[[0,7],[-1,6]]]},
 {n:'Fade flat',k:'Short',f:'bunch',r:[[[0,8],[3,32]],[[0,1],[11,3]],[[0,6],[1,5]],[[0,8],[3,32]]]},
 {n:'Deep outs',k:'Medium',f:'spread',r:[[[0,13],[4,14]],[[0,18],[0,38]],[[0,5],[-10,6]],[[0,13],[4,14]]]},
 {n:'Over',k:'Medium',f:'left',r:[[[0,16],[0,40]],[[0,9],[-20,17]],[[0,4],[-15,6]],[[0,14],[-1,12]]]},
 {n:'Fake slide',k:'Medium',f:'ace',pa:1,r:[[[0,13],[3,11]],[[4,-1],[12,2]],[[0,7],[-20,12]],[[0,16],[-12,30]]]},
 {n:'Slant and go',k:'Deep',f:'spread',r:[[[0,3],[-4,7],[0,42]],[[0,6],[-1,5]],[[0,12],[-8,30]],[[0,3],[-4,7],[0,42]]]},
 {n:'Deep crossers',k:'Deep',f:'stack',r:[[[0,18],[-20,26]],[[0,3],[-14,5]],[[0,12],[3,40]],[[0,14],[-18,18]]]},
 // quarterback runs built for the middle of the line
 {n:'QB sneak',k:'Run',f:'tight',qbd:1,snk:1,qx:0,path:[[0,-1],[0,2],[0,5]]},{n:'QB power',k:'Run',f:'gun',qbd:1,led:1,qx:1.6,path:[[.4,-4],[1.7,0],[1.2,11]]}
];
// Trick plays. by = that receiver takes the handoff, fl = flea flicker, fk = lined up to kick, path = how the runner is drawn
const TRK=[
 {n:'End around',k:'Run',f:'ace',run:8.5,by:0,path:[[-3,-4.4],[4,-4],[8.5,1],[10,12]]},{n:'Reverse',k:'Run',f:'ace',run:-8.5,by:3,path:[[3,-4.4],[-4,-4],[-8.5,1],[-10,12]]},
 {n:'Flea flicker',k:'Deep',f:'ace',pa:1,fl:1,r:[[[0,16],[-10,42]],[[0,3],[0,3.5]],[[0,12],[-14,20]],[[0,20],[0,45]]]},
 {n:'Halfback pass',k:'Deep',f:'ace',pa:1,tp:'hb',roll:6.5,r:[[[0,18],[-4,42]],[[-4,3],[-10,13]],[[0,10],[8,18]],[[0,4],[-2,20],[-2,42]]]},
 {n:'Pass to the QB',k:'Medium',f:'gun',pa:1,tp:3,roll:5,r:[[[0,14],[-16,18]],[[-3,2],[-9,9],[-12,24]],[[0,20],[0,45]],[[0,3],[-6,5]]]},
 {n:'Hook and ladder',k:'Medium',f:'spread',lad:1,r:[[[0,13],[1,11]],[[0,6],[-7,8]],[[0,6],[7,8]],[[0,13],[1,11]]]},
 {n:'Option right',k:'Run',f:'ace',qbd:1,opt:1,qx:8,path:[[4,-5],[8,-2],[10,10]]},{n:'Option left',k:'Run',f:'gun',qbd:1,opt:1,qx:-8,path:[[-4,-5],[-8,-2],[-10,10]]},
 {n:'Statue of Liberty',k:'Run',f:'gun',run:-8,draw:1,st:1,path:[[1.4,-6],[-6,-5],[-8.5,1],[-10,12]]}],
 // run or pass, decided after the snap by watching one linebacker
 RPO=[{n:'RPO slant',k:'Short',f:'gun',rpo:1,run:2.6,path:[[0,-4],[2.6,1],[3,10]],r:[[[0,3],[-14,13]],[[4,0],[10,3]],[[0,3],[-12,10]],[[0,14],[0,30]]]},
 {n:'RPO glance',k:'Medium',f:'ace',rpo:1,run:-2.6,path:[[0,-4],[-2.6,1],[-3,10]],r:[[[0,6],[-11,17]],[[4,0],[10,3]],[[0,4],[-13,8]],[[0,7],[-1,6]]]},
 {n:'RPO bubble',k:'Short',f:'gun',rpo:1,run:-4.4,path:[[0,-4],[-4.4,1],[-5,10]],r:[[[0,8],[-1,7]],[[4,0],[9,3]],[[3,-1.4],[8,.6],[9,14]],[[0,3],[-12,9]]]}],
 FAKE={punt:[{n:'Fake punt pass',k:'Fake',f:'spread',fk:'punt',r:[[[0,12],[-8,24]],[[0,7],[9,9]],[[0,8],[-2,7]],[[0,20],[0,42]]]},{n:'Punter runs',k:'Fake',f:'spread',fk:'punt',qbd:1,qx:6,path:[[4,-4],[6,1],[7,12]]}],
 fg:[{n:'Fake field goal',k:'Fake',f:'tight',fk:'fg',r:[[[0,3],[10,9]],[[3,-1],[11,3]],[[0,6],[8,16]],[[0,14],[-8,28]]]},{n:'Holder runs',k:'Fake',f:'tight',fk:'fg',qbd:1,qx:-7,path:[[-6,-3],[-8,1],[-9,12]]}]};
// a fake only fools them on 4th down, and only the first time in a game
const fooled=()=>G.down==4&&!(live2()?MP.fk:G.fku);
const BLOCK=[[[0,5],[-4,12]],[[0,1],[0,2]],[[0,4],[-3,10]],[[0,5],[-4,12]]];
const CALLS={c3:{n:'Cover 3',d:'Zone, safe deep'},c2:{n:'Cover 2',d:'Zone, tight short'},man:{n:'Man',d:'One safety helps'},press:{n:'Press',d:'Jam receivers'},blitz:{n:'Blitz',d:'Send linebackers'},stuff:{n:'Run stuff',d:'Crowd the line'}};
const THROWS={bullet:{n:'Bullet',T:d=>.24+d/35,err:1.1},touch:{n:'Touch',T:d=>.42+d/26,err:1},lob:{n:'Lob',T:d=>1.0+d/24,err:1.15}};

const KN={ws:.42,cs:.85,lag:.4,dl:.03,hold:1.15,tell:.17,con:.12,hit:.09};
let G=null,S=null,ev=[],MODE='';const foe=()=>G.foe||TEAMS[(HT+G.lv*7)%32],live2=()=>typeof MP!='undefined'&&!!MP;
const emit=(e,o)=>ev.push({e,...o}),up=k=>(G.ups||{})[k]||0,opu=k=>(G.oup||{})[k]||0;
function newGame(lv,ups,g){G=Object.assign({lv,ups:ups||{},sc:[0,0],clock:300,pat:0,wind:Math.round(rnd(-1,1)*[9,7,16,13][(lv-1)%4]),poss:0,los:35,first:45,down:1,ot:0,mo:0,st:{yd:0,int:0,sack:0,td:0,hit:0}},g||{});S={type:'touch',guess:'',call:'c3',play:PLAY0};lineup()}
function man(team,role,x,y,spd,o){return{team,role,x,y,vx:0,vy:0,spd,h:team?Math.PI:0,fall:0,stun:0,arm:0,catch:0,ph:rnd(6),...o}}
function lineup(play,cov){
 const L=G.los,hard=G.hd!==undefined?G.hd:live2()?(G.lv-1)/9:clamp((G.lv-1)/9*.75+DH[dif()],0,1),mine=G.poss==0,X=live2()?0:Math.min(2,EDGE[dif()]+(G.xh?1:0));S.X=X;
 const oe=mine?0:.06+.94*hard,de=mine?hard:.3; // how good each side is
 Object.assign(S,{ph:'pre',cad:0,cdn:0,cw:0,got:0,mesh:0,rk:0,sp:null,tt:undefined,rd_:0,pl:0,hr_:null,pit:0,mate:null,pf:null,key:null,mk:(S&&S.mk||0)+1,bob:0,lk:0,lw:0,wf:0,lc:0,spin:0,hurd:0,vm:0,gold:0,gt:0,gz:0,lock:0,flag:null,pen:null,t:0,ball:null,run:null,res:null,focus:1,moves:2+(hard>.4),fat:0,ft:0,mcd:0,aim:null,safe:0,steer:0,burst:0,rb:0,pump:1,joy:null,k:null,qbT:0,why:'',oe,de,tell:null,tk:0,gap:rnd()<.5?-1:1,gapT:.9,big:0,loose:null,hot:0,wob:0,scr:0,gut:0,sfd:0,ko:0,thr:0,wrap:null,stiff:null,brk:0,vt:0,vs:0,as:0,hm_:0,rn:undefined,sv:null,cst:'',qy:G.los-8.2});
 S.play=play||S.play;if(cov)S.call=cov;const P=S.play,run=P.run!==undefined,c=S.call;
 const ws=mine?8+up('legs')*.28:lerp(8.1,8.8,hard)+X*KN.ws;
 S.qb=man(0,'qb',0,L-5,5.2,{tx:0});
 S.ol=[-3.4,-1.7,0,1.7,3.4].map(x=>man(0,'ol',x,L-.8,4.6));
 const FM=FORMS[P.f]||FORMS.spread;const SP=FM.p.slice(),tp=P.tp;if(tp!==undefined){const a=SP[1];if(tp=='hb')SP[1]=[0,5];else{const c=SP[tp];SP[tp]=a;SP[1]=[0,5];S.tq=c}if(tp=='hb')S.tq=a}if(run&&P.by>=0)[SP[1],SP[P.by]]=[SP[P.by],SP[1]];S.wr=SP.map(([x,bk],i)=>{const jet=run&&i==1&&P.by>=0,b=run&&i==1&&!jet,f=!mine&&!run&&i==1&&S.fake&&bk<4;return man(0,b||jet?'rb':'wr',b?(P.run>0?-1.9:1.9):f?S.fake*1.9:x,L-(b||f?5.3:bk),ws,{i,s:Math.sign(x)||1,leg:0,x0:x,y0:L,bk:b||f||bk>4?1:0})});
 const cs=(mine?lerp(7.75,8.6,de)+X*KN.cs+opu('cover')*.22:lerp(7.55,7.6,hard)+up('cover')*.2),z=c=='c3'||c=='c2';
 S.lag=mine?lerp(.33,.12,de)*(1-X*KN.lag)-opu('cover')*.05:.48+X*KN.dl-up('cover')*.06;
 const hold=mine?up('line')*.5-opu('rush')*.4:lerp(.35,1.15,hard)+X*KN.hold-up('rush')*.35;
 S.dl=[-4.4,-1.5,1.5,4.4].map((x,i)=>man(1,'dl',x,L+.8,5.5+de*.5,{beat:rnd(lerp(3.3,2.6,de),lerp(6,4.5,de))+hold,ol:S.ol[i<2?i:i+1]}));
 const lbY=c=='blitz'?2.4:c=='stuff'?2.8:4.8,lb=[-3.4,3.4].map(x=>man(1,'lb',x,L+lbY,7));
 const off=c=='press'?1.3:z?6.5:live2()?3.8:rnd(3,4.6),cb=[-12.6,12.6,-7.4].map((x,i)=>man(1,'cb',c=='stuff'&&i==2?-6:x*.98,Math.min(105,L+(i==2?(c=='stuff'?2.6:z?4.6:off):off)),cs));
 const sf=man(1,'s',c=='c2'?8:live2()?0:rnd(-2,2),Math.min(107,L+({blitz:9,stuff:9,c2:15}[c]||14)),cs+.1);
 if(mine&&G.hot&&G.hot[1]>1&&S.wr[G.hot[0]]){const w=S.wr[G.hot[0]];w.spd*=1.05;w.fire=1}
 S.db=[...cb,...lb,sf];
 // corners walk out to whoever they face, whatever the formation
 {const W=S.wr,z_=Math.min(105,L+4.8);cb[0].x=W[0].x*.98;cb[1].x=W[3].x*.98;if(!(c=='stuff'))if(W[1].bk){cb[2].x=W[2].x<0?W[2].x:-6;cb[2].y=z_}else cb[2].x=W[1].x*.98;if(P.f=='bunch'||P.f=='stack'){cb[2].y+=1.6}if(W[2].x>0&&W[1].x>3)lb[1].x=4.6,lb[0].x=-1.6;if(W[2].x<0)lb[0].x=-4.6,lb[1].x=1.6}
 if(c=='man'||c=='press'||c=='stuff'){cb[0].m=0;cb[1].m=3;cb[2].m=1;lb[1].m=2;lb[0].z=[0,L+6,7];sf.z=[0,L+18,30];sf.deep=1}
 if(c=='blitz'){cb[0].m=0;cb[1].m=3;cb[2].m=1;sf.m=2;lb.forEach((b,i)=>{b.rush=1;b.beat=(i?1.2:rnd(1.8,2.6))+(mine?up('line')*.4:-up('rush')*.2)})}
 if(c=='c3'){cb[0].z=[-12,L+15,9];cb[1].z=[12,L+15,9];sf.z=[0,L+18,10];cb[0].deep=cb[1].deep=sf.deep=1;cb[2].z=[-10,L+6,7];lb[0].z=[-3,L+7.5,6];lb[1].z=[8,L+6.5,7]}
 if(c=='c2'){cb[0].z=[-13,L+6,8];cb[1].z=[13,L+6,8];cb[2].z=[-9,L+18,11];sf.z=[9,L+18,11];cb[2].deep=sf.deep=1;cb[2].y=Math.min(106,L+13);lb[0].z=[-4.5,L+7,6];lb[1].z=[4.5,L+7,6]}
 S.off=[S.qb,...S.ol,...S.wr];S.def=[...S.dl,...S.db];S.all=[...S.off,...S.def];S.u=mine&&!live2()?null:lb[0];
 if(!mine&&!live2()&&S.pu>=0&&S.def[S.pu])S.u=S.def[S.pu];S.me=null;S.cbT=undefined;if(MODE=='cr'&&G.cr&&G.poss&&G.cr.def)crLine();else if(MODE=='cr'&&G.cr&&!G.poss&&G.cr.pos=='WR')crLineW();
 if(tp!==undefined){S.qb.x=S.tq[0];S.qb.y=L-S.tq[1];S.qy=L-6.2;S.wr[1].bk=1}
 if(P.snk)S.qb.y=L-1.75;
 if(P.rpo)S.key=S.db[P.run>0?4:3];
 if(P.fk){const pt=P.fk=='punt';S.qb.y=L-(pt?12:7.2);S.qy=S.qb.y+.6;if(fooled()){if(pt){sf.x=0;sf.y=Math.min(107,L+36);sf.z=[0,L+30,12];sf.deep=1;cb[2].y=Math.min(106,L+13);S.dl.forEach(d=>d.beat+=.7)}else{lb.forEach(b=>b.y=L+2);sf.y=Math.min(106,L+5);cb[2].y=Math.min(106,L+2.4);S.lag*=1.35}}}
 // a defense that never gets to huddle is a step slow, and so are your legs
 if(mine&&G.hu&&!live2()){const h=G.hu;S.lag+=.032*h;S.fat=.30*h;S.dl.forEach(d=>d.beat+=.20*h);for(const d of S.def)d.spd-=.07*h}
 if(typeof rvSpeed=='function')rvSpeed();if(typeof dySpeed=='function')dySpeed();S.wz=typeof wzNow=='function'?wzNow():0;if(typeof abSet=='function')abSet();
 // early levels are played against fewer defenders
 if(mine&&G.nd){const K=[sf,lb[0],cb[0],lb[1],S.dl[1],cb[1],S.dl[2],cb[2],S.dl[0],S.dl[3]];K.slice(G.nd).forEach(d=>d.gone=1);away()}
}
// Bodies have weight: a push builds over a few hundredths of a second, sprinters gain less the faster they already go, and braking is quicker than starting.
const ab=(p,k)=>!!p&&p.ab===k,abS=p=>{if(typeof abSay=='function')abSay(p)};
function go(p,tx,ty,sp,dt,ac=20){if(S.wz==3)ac*=.80;else if(S.wz==2)ac*=.92;const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy)||1e-6,v=Math.min(sp,d*5);let ax=(dx/d*v-p.vx)*13,ay=(dy/d*v-p.vy)*13;const a=hyp(ax,ay),u=hyp(p.vx,p.vy),fw=u>1&&a>.01?(ax*p.vx+ay*p.vy)/a/u:0,m=ac*(fw>0?1.18-.40*fw*Math.min(1,u/(p.spd||8)):1.18);if(a>m){ax*=m/a;ay*=m/a}
 if(!(S.t-p.gt<.05&&S.t>=p.gt)){p.gx=ax*.4;p.gy=ay*.4}p.gt=S.t;const e=1-Math.exp(-dt/.040);p.gx+=(ax-p.gx)*e;p.gy+=(ay-p.gy)*e;p.vx+=p.gx*dt;p.vy+=p.gy*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
function route(w,dt){
 const R=(S.play.r||BLOCK)[w.i],q=R[Math.min(w.leg,R.length-1)],pv=R[w.leg-1]||[0,0];let tx=w.x0+w.s*q[0],ty=w.y0+q[1];const last=w.leg>=R.length-1,stop=last&&q[1]<pv[1];
 if(last&&!stop){const d=hyp(q[0]-pv[0],q[1]-pv[1])||1;tx+=w.s*(q[0]-pv[0])/d*22;ty+=(q[1]-pv[1])/d*22}
 tx=clamp(tx,-HX+1.2,HX-1.2);ty=Math.min(ty,108.5);if(!last&&hyp(tx-w.x,ty-w.y)<.9)w.leg++;
 go(w,tx,ty,w.spd*(stop?.85:1)*(w.jam>0?.45:1),dt,24);
}
function lead(w,T){if(w==S.me&&S.wf&&!G.poss)return{...w,x:clamp(w.x+w.vx*T*.92,-HX+.6,HX-.6),y:Math.min(w.y+w.vy*T*.92,109)};const c={...w,jam:0};for(let t=0;t<T;t+=.05)route(c,.05);return c}
const airT=d=>THROWS[S.type].T(d)*(d>18&&ab(S.qb,'cannon')?.89:1);
// Aiming. You choose the exact spot; the nearest receiver only tugs it slightly.
function aimAt(tx,ty){const q=S.qb;tx=clamp(tx,-HX-4,HX+4);ty=clamp(ty,q.y+3,Math.min(q.y+60,109.5));
 {const t=airT(hyp(tx-q.x,ty-q.y));if(t>1&&G.wind&&!(typeof WX!='undefined'&&WX==7))tx=clamp(tx+G.wind*.085*(t-1),-HX-4,HX+4)}
 const T=airT(hyp(tx-q.x,ty-q.y));let best=null,bd=3.4;for(const w of S.wr){if(w.role=='rb')continue;const c=lead(w,T),d=hyp(c.x-tx,c.y-ty);if(d<bd){bd=d;best={w,c}}}
 if(best&&bd<2.2){tx=lerp(tx,best.c.x,.4);ty=lerp(ty,best.c.y,.4)}
 return{x:tx,y:ty,w:best&&best.w,rx:tx,ry:ty,err:1}}
const xp_=k=>G.cr&&G.cr.x[k]||0;
function pressure(){let m=9;for(const d of S.def)if(d.role=='dl'||d.rush||G.cr&&d==S.u)m=Math.min(m,hyp(d.x-S.qb.x,d.y-S.qb.y));return m}
function spread(d,held){const sp=hyp(S.qb.vx,S.qb.vy);return(.3+d*.02)*THROWS[S.type].err*(1+2*Math.exp(-held/(.3-up('arm')*.06)))*(sp>1.5?1.6:1)*(pressure()<2.6&&!ab(S.qb,'ice')?1.5:1)*(S.wz==2?1.12:1)}
function arc(q,a,T){const z0=2.2,z1=S.type=='lob'?2.2:1.5;return{z0,vz:(z1-z0)/T+5.35*T}}
function throwTo(a,err=0){if(flBusy()){S.aim=null;if(!G.poss&&typeof pop=='function')pop('Wait for the pitch');return}S.thr=1;const q=S.qb,r=err*Math.sqrt(Math.random()),n=rnd(6.283),x=a.x+Math.cos(n)*r,y=a.y+Math.sin(n)*r,T=airT(hyp(x-q.x,y-q.y));
 S.ball={x0:q.x+.35,y0:q.y+.5,x:q.x,y:q.y,z:2.2,tx:x,ty:y,T,t:0,type:S.type,...arc(q,a,T)};S.ph='air';S.aim=null;q.arm=.5;
 let b=null,bd=99;for(const w of S.wr){if(w.role=='rb')continue;const c=lead(w,T),d=hyp(c.x-x,c.y-y);if(d<bd){bd=d;b=w}}S.ball.w=b;S.def.forEach(d=>{d.re=S.lag*rnd(.7,1.3)+(d.bite>0?.3:0);d.tried=0});
 // the right read pays: men who bought the fake are late, men who did not are waiting for it
 if(S.play.rpo){S.rk=S.kup?1:-1;if(S.mesh){S.mesh=0;S.pl=S.t;if(!G.poss)S.rd_=S.rk}S.def.forEach(d=>{if(d==S.u&&(G.poss||live2()))return;if(S.kup){d.re+=.45;if(d.role=='lb')d.tried=1}else d.re*=.25})}else if(S.play.fl)S.def.forEach(d=>d.re*=S.old?.2:.5);
 {const h=S.dl.find(d=>!d.gone&&!d.fall&&hyp(d.x-q.x,d.y-q.y)<1.7);if(h&&Math.random()<(G.poss?.03:.07)*pace())flagOn('Roughing the passer','d',{y:15,tack:1,first:1,x:q.x,fy:q.y});else if(!G.poss&&S.t>4.4&&!S.scr&&Math.random()<.14)flagOn('Holding','o',{y:10,x:q.x+1,fy:G.los})}
 if(G.poss==1||live2())pickNear(x,y);emit('throw')}
function pumpFake(a){if(!S.pump||S.ph!='pass')return;S.pump=0;S.qb.arm=.3;for(const d of S.db){if(d.rush)continue;const r=hyp(d.x-a.x,d.y-a.y);if(d.z?r<16:r<8&&Math.random()<.5){d.bite=d.z?.8:.5;d.bx=a.x;d.by=a.y}}emit('pump')}
// a wet ball or a hard hit can knock it loose on any tackle
function loose_(o){const R=S.run,d=o&&o.p;if(!R||!d||o.lay||G.pat||S.ph!='run'||R==S.qb&&S.scr&&S.rb)return 0;const k=((S.wz==2?.016:S.wz==3?.007:0)+(ab(d,'hitter')?.05:0)+(G.poss&&G.cs_&&G.cs_.take||0)*.022)*(ab(R,'sure')?.25:1);if(!k||Math.random()>=k)return 0;for(const q of S.def)q.wr=0;S.wrap=null;if(d.ab=='hitter')abS(d);d.dive=0;fumble(R,Math.sign(R.x-d.x)||1,.4);return 1}
function end(type,y,o){if(S.ph=='dead')return;if(type=='tackle'&&loose_(o))return;if(type=='sack'&&o&&ab(o.p,'sacker'))abS(o.p);S.ph='dead';S.paid=0;S.res={type,y,...o};S.dt=0;lateFlag();S.pen=S.flag?ruling(S.flag):null;bkNote(S.res);emit('end',S.res)}
// ---- penalties: side 'o' or 'd', yards, spot = where a pass foul happened, tack = added to the end of the play, first = automatic first down ----
const refsOn=()=>!live2()&&!G.pat&&!S.ko&&S.ph!='kick'&&!S.k,easy=()=>G.nd!==undefined&&G.left!==undefined;
// full games are called to about three flags: the refs look harder when they are behind that pace, and stop there
function pace(){if(easy())return 1;const n=G.st.fl||0;return n>2?0:G.ot?1:clamp(1+(4.4*(1-G.clock/300)-n)*2.2,.3,14)}
function flagOn(n,side,o){if(S.flag||!refsOn()||!pace())return 0;if(side=='o'&&!G.poss&&easy())return 0;S.flag={n,side,y:0,...o};G.st.fl=(G.st.fl||0)+1;emit('flag',{n,side,x:o.x||0,fy:o.fy||G.los});return 1}
function lateFlag(){const r=S.res,b=S.ball,R=Math.random(),k=pace();if(S.flag||!refsOn())return;
 if(r.type=='inc'&&b&&r.why=='Broken up'&&R<(G.poss?.06:.17)*k)flagOn('Pass interference','d',{spot:b.ty,first:1,x:b.tx,fy:b.ty});
 else if(r.type=='tackle'&&r.p&&!r.slide&&S.run&&R<.014*k)flagOn('Face mask','d',{y:15,tack:1,first:1,x:S.run.x,fy:r.y});
 else if(G.poss&&r.type!='inc'&&r.type!='sack'&&r.type!='pen'&&R>1-.035*k)flagOn('Holding','o',{y:10,x:rnd(-3,3),fy:G.los+1})}
// what the play is worth to the team with the ball
function worth(y,first,down){return y>=100?1000:down>4&&!first?-900:y+(first?25:0)-(down-G.down)*4}
function ruling(F){const r=S.res,T=r.type,L=G.los,lost=T=='int'||T=='ret'||T=='fg',at=T=='inc'||T=='pen'?L:r.y,lv=easy();let P;
 if(F.side=='o')P=L-Math.min(F.y,L/2);else if(F.spot!==undefined)P=F.spot>=100?99:Math.max(L+1,F.spot);else{const B=F.tack&&!lost&&T!='inc'?Math.max(L,Math.min(99,at)):L;P=B+Math.min(F.y,(100-B)/2)}
 P=clamp(Math.round(P),1,99);const first=!!F.first||F.side=='d'&&P>=G.first,play=T=='td'?1000:lost||at<=0&&T!='inc'?-1000:worth(at,at>=G.first,G.down+1),pen=worth(P,first,G.down);
 let acc=T=='pen'||(F.side=='d'?pen>=play:pen<play);
 if(lv&&T!='pen'){const l=LV,won=l&&(G.poss?lost||T=='sack'||l.t=='def'&&at<G.first:T=='td'||l.to&&!lost&&at>=l.to);acc=F.side=='d'?(G.poss?T!='td'&&at<G.first:!won):!won}
 return{...F,acc,P,first,yd:Math.abs(P-L)}}
function enforce(){const p=S.pen,bad=(p.side=='d')==(G.poss==1);G.los=p.P;G.st.pn=(G.st.pn||0)+(bad?1:0);if(p.first){G.down=1;G.first=Math.min(100,G.los+10);G.fd=1}
 if(p.side=='d'&&G.clock<=0&&!G.ot)G.clock=1;const tie=G.sc[0]==G.sc[1];if(G.clock<=0&&!G.ot){if(!tie)return{over:1,msg:''};G.ot=1;return{msg:'Overtime. Next score wins'}}return{msg:''}}
function start(w,keep){S.run=w;S.ph='run';S.grace=.12;S.think=0;w.catch=.42;w.vx*=keep;w.vy*=keep;if(G.poss==1||live2())pickNear(w.x,w.y+4);emit('catch',{keep,how:S.cst})}
// ---- momentum and takeover ----
function mo(x){if(live2())return;G.mo=clamp((G.mo||0)+x,0,1)}
function takeover(){if((G.mo||0)<1||S.tk>0||S.ph=='pre'||S.ph=='dead'||S.ph=='kick')return;G.mo=0;S.tk=5;S.focus=1;if(!G.poss)S.fat=0;emit('takeover')}
// ---- turnovers you run back yourself ----
function runBack(p,how){if(G.poss==0||p.y>=100||S.me&&p!=S.me)return end('int',p.y,{p,fum:how=='fum'?1:0});S.ph='ret';S.run=p;S.u=p;S.how=how;S.ball=null;S.tell=null;S.moves=2;S.burst=S.safe=0;S.grace=.45;p.catch=.35;p.leap=p.dive=p.stun=p.fall=0;p.rush=0;p.push=0;for(const a of S.all)a.push=0;emit('steal',{how})}
function fumble(R,dx,dy){S.ph='loose';S.run=null;S.rb=0;R.fall=1.6;R.stun=1.8;R.catch=0;S.loose={x:R.x,y:R.y,z:1.1,vx:dx*rnd(3,6)+rnd(-3,3),vy:dy*rnd(3,6)+rnd(-3,3),vz:rnd(3,5),t:0};S.ball=null;emit('fumble',{x:R.x,y:R.y})}
const base=p=>p.role=='ol'?5:p.role=='dl'?5.6:p.role=='qb'?5.6:Math.min(8,p.spd);
function chaos(dt){
 const u=S.u,F=S.loose,R=S.run;S.grace-=dt;S.safe-=dt;S.burst-=dt;S.mcd-=dt;S.fat=Math.max(0,(S.fat||0)-dt*.62);
 const user=(p,v)=>S.joy?(go(p,p.x+S.joy.x*6,p.y+S.joy.y*6,v*(1+(G.poss?xp_('spd')*.022:0)),dt,30),1):0;
 if(S.ph=='loose'){F.t+=dt;F.vz-=10.7*dt;F.x+=F.vx*dt;F.y+=F.vy*dt;F.z+=F.vz*dt;if(F.z<.15){F.z=.15;F.vz=Math.abs(F.vz)*.55;F.vx=F.vx*.6+rnd(-1.4,1.4);F.vy=F.vy*.6+rnd(-1.4,1.4);if(Math.abs(F.vz)<.8)F.vz=0}
  F.x=clamp(F.x,-HX+.3,HX-.3);
  for(const p of S.all){if(p.fall>0||p.stun>0){go(p,p.x,p.y,0,dt);continue}if(p==u&&user(p,base(p)*1.12));else{const r=hyp(F.x-p.x,F.y-p.y);if(r<11)go(p,F.x+F.vx*.2,F.y+F.vy*.2,base(p)*(p.team?.96:.9),dt,20);else go(p,p.x,p.y,1,dt)}
   if(F.t>.35&&F.z<1.4&&hyp(F.x-p.x,F.y-p.y)<(p==u?1.15:.75)){if(p.team){S.loose=null;return runBack(p,'fum')}S.run=p;S.loose=null;return end('tackle',F.y,{p:null,why:'They recovered it'})}}
  if(F.t>4.5)end('tackle',F.y,{why:'They recovered it'});return}
 // return: head for y = 0
 const v=8.2*(S.tk>0?1.12:1);
 if(S.burst>0&&S.dir){R.vx=S.dir*11;R.vy=Math.min(R.vy,-v*.6);R.x+=R.vx*dt;R.y+=R.vy*dt}else if(S.burst>0)go(R,R.x,R.y-9,v*1.14,dt,40);
 else if(S.joy)go(R,R.x+S.joy.x*8,R.y+Math.min(S.joy.y,.2)*8-2,v,dt,28);else{let bs=0,bv=-99;for(const k of[-.8,0,.8]){let m=9;for(const o of S.off)if(!o.fall)m=Math.min(m,hyp(o.x-R.x-k*5,o.y-R.y+5));const e=Math.abs(R.x+k*5)>HX-1?-5:0;if(m+e-Math.abs(k)>bv){bv=m+e-Math.abs(k);bs=k}}go(R,R.x+bs*8,R.y-8,v*.94,dt,24)}
 if(R.y<=0)return end('ret',0,{td:1});if(Math.abs(R.x)>HX)return end('ret',R.y,{oob:1});
 for(const d of S.def){if(d==R||d.fall>0||d.stun>0){if(d!=R)go(d,d.x,d.y,0,dt);continue}let t=null,m=9;for(const o of S.off){if(o.fall>0||o.y>R.y+1)continue;const r=hyp(o.x-d.x,o.y-d.y);if(r<m){m=r;t=o}}if(t){go(d,t.x,t.y+.6,base(d),dt);d.blk=t}else go(d,R.x+(d.x<R.x?-3:3),R.y-4,base(d)*.9,dt)}
 for(const o of S.off){if(o.fall>0||o.stun>0){go(o,o.x,o.y,0,dt);continue}let sp=base(o)*.97;for(const d of S.def)if(d!=R&&d.blk==o&&hyp(d.x-o.x,d.y-o.y)<1.4)sp*=.3;const r=hyp(R.x-o.x,R.y-o.y),t=Math.min(1,r/8);go(o,R.x+R.vx*t,R.y+R.vy*t,sp,dt,15);
  if(r<1.15&&S.grace<0){if(S.safe>0&&beat(o,S.dir)){o.stun=S.dir?.8:1.2;if(!S.dir){o.fall=1.2;S.wob=.2;emit('hit',{x:o.x,y:o.y})}}else return end('ret',Math.max(.5,R.y),{p:o})}}
}
// how the receiver will go up for this one, settled just before it arrives
// the last few steps: he adjusts his feet to the ball if you got him close enough
function reachBall(w,dt){const b=S.ball,l=b.T-b.t,dx=b.tx-w.x,dy=b.ty-w.y,d=hyp(dx,dy);if(l<.55&&d<2.2&&d>.05){const s=Math.min(d,2.6*dt);w.x+=dx/d*s;w.y+=dy/d*s}}
function howCatch(b){const w=b.w;if(!w||S.ko)return;if(S.gold&&w!=S.me){b.how=S.cst=['one','one','high'][rnd(3)|0];b.t1=b.t;b.dz=2.72-(b.type=='lob'?2.2:1.5);return}const left=b.T-b.t,d=hyp(b.tx-w.x,b.ty-w.y),miss=d-w.spd*1.06*left,n=S.db.reduce((m,c)=>Math.min(m,c.fall?9:hyp(c.x+c.vx*left*.6-b.tx,c.y+c.vy*left*.6-b.ty)),9),v=hyp(w.vx,w.vy),bx=b.tx-b.x0,by=b.ty-b.y0,away=v>4?(w.vx*bx+w.vy*by)/v/(hyp(bx,by)||1):0;
 b.how=miss>.85?'dive':Math.abs(b.tx)>HX-1&&Math.abs(b.tx)<HX+.3?'toe':n<1.7&&b.type!='bullet'?'high':away>.80&&b.type!='bullet'?'over':miss>.45||v>6&&Math.random()<.16?'one':b.type=='bullet'&&Math.random()<.35?'low':n<1.5?'high':'catch';S.cst=b.how;b.t1=b.t;b.dz=({high:2.72,toe:2.5,one:2.3,over:2.0,low:.95,dive:.55}[b.how]||1.6)-(b.type=='lob'?2.2:1.5)}
// a perfect throw still has to be caught: the ring closes in slow motion and the window is small
const GTAP=.055,slowOff=()=>!!live2()||!!(S.me&&!G.poss)||typeof calm!='undefined'&&!!calm,GS=()=>slowOff()?.7:.42,GW=()=>S.me&&!G.poss?clamp(.036+up('hands')*.006+(S.tl_||0)*.004,.028,.06):slowOff()?.05:MODE=='cr'&&G.cr&&G.cr.vis>97?.025:.021;
function catchTap(){const b=S.ball,sb=typeof subT=='function'?subT():0;if(S.ph!='air'||S.fair||G.poss&&!live2()||!b||b.jq)return;if(S.gold){const r=b.T-b.t-sb;if(r>GS())return;const e=Math.abs(r-GTAP),w=GW();b.jq=e<w?2:e<w*2.2?1:-1;emit('ctap',{q:b.jq,g:1});return}const r=Math.abs(b.T-b.t-sb-.10);b.jq=r<.085?2:r<.2?1:-1;emit('ctap',{q:b.jq})}
// your own receiver: where he is, how tight the coverage is and what kind of catch it is all matter
function myCatch(b,c,d){const w=b.w,r=hyp(w.x-b.tx,w.y-b.ty),H=b.how=r>1.0?'dive':b.how=='dive'?'one':b.how||'catch',h=up('hands'),tight=c&&d<1.5?1.5-d:0,no=why=>{S.gold=0;w.catch=.3;if(H=='dive'){w.fall=1.3;w.stun=1.1}tip_(b,tight>.3);return end('inc',0,{why})};
 if(Math.abs(b.tx)>HX||b.ty>110){S.gold=0;return end('inc',0,{why:'Out of bounds'})}if(r>2.3)return no('Out of reach');
 const p=clamp(({dive:.80,one:.86,toe:.88,high:.93,low:.93,over:.95}[H]||.97)-tight*.30+h*.05+[-.34,-.05,.02,.05][S.tl_||0],.25,S.tl_?.985:.40);if(Math.random()>p)return no(tight>.3?'Broken up':H=='one'||H=='dive'?'Off his fingertips':'Dropped');
 S.cst=H=='dive'?'dive':H;S.gt=.95;w.x=lerp(w.x,b.tx,.45);w.y=lerp(w.y,b.ty,.45);
 if(H=='dive'){S.run=w;w.catch=.42;w.fall=9;emit('catch',{keep:0,how:'dive'});S.how='catch';return b.ty>=100?end('td',100,{how:'catch',lay:1,gold:1}):end('tackle',Math.max(w.y,b.ty),{p:null,lay:1,great:1,gold:1})}
 if(tight>.2&&Math.random()<.4)S.bob=.36;if(b.ty>=100){S.run=w;w.catch=1;return end('td',100,{how:'catch',gold:1})}
 if(c&&d<1.6)c.stun=Math.max(c.stun||0,.12);return start(w,{over:.95,catch:.82,one:.66,low:.42,high:.34,toe:.2}[H]||.7)}
// a ball knocked away or dropped comes off the hands and bounces
function tip_(b,hard){const l=hyp(b.tx-b.x0,b.ty-b.y0)||1,f=hard?rnd(.5,3):rnd(1.5,3.5);b.dv=[(b.tx-b.x0)/l*f+rnd(-3,3)*(hard?1.3:.5),(b.ty-b.y0)/l*f+rnd(-1,1)*(hard?2:.6),hard?rnd(1.5,4.2):rnd(.4,1.8)]}
// your own defender: a clean break on the ball is usually a breakup. The pick is there when you beat him to the spot
function myPick(b,u,o){const r=hyp(u.x-b.tx,u.y-b.ty),k=xp_('ball');if(!u.jq||r>2.0+k*.14+(S.tk>0?.5:0))return 0;const beat_=o-r,cut=u.y<b.ty+.3;u.x=lerp(u.x,b.tx,.3);u.y=lerp(u.y,b.ty,.3);u.catch=.5;
 const p=u.jq==2&&r<1.35?clamp(.16+k*.075+clamp(beat_,-.6,1.4)*.22+(cut?.05:0)+(b.type=='lob'?.06:0)+(S.tk>0?.15:0),.05,.62):.03;
 if(Math.random()<p){S.cst=u.leap>0?'high':'catch';if(Math.random()<.35)S.bob=.36;if(b.ty>=100)end('int',b.ty,{p:u});else runBack(u,'int');return 1}
 if(Math.random()<(u.jq==2?.96:.76)-Math.max(0,r-1.1)*.25){const dr=u.jq==2&&beat_>.15&&r<1.1&&Math.random()<.45;tip_(b,!dr);end('inc',0,{why:dr?'Almost picked':u.jq==2?'Broken up by you':'Swatted away',mine:1});return 1}return 0}
// how far a defender stands from the line the ball is flying on
function segD(d,b){const x=b.tx-b.x0,y=b.ty-b.y0,l=hyp(x,y)||1;return Math.abs((d.x-b.x0)*y-(d.y-b.y0)*x)/l}
function land(){
 let b=S.ball,q=S.qb,near=a=>a.map(p=>[p.stun>0?99:hyp(p.x-b.tx,p.y-b.ty),p]).sort((p,q)=>p[0]-q[0])[0],[o,w]=near(S.wr.filter(w=>w.role!='rb')),[d,c]=near(S.db),h=G.poss==0?up('hands'):0,u=S.u;if(c!=u||!G.poss&&!live2())d=Math.max(0,d+(S.play.rpo?S.rk>0?.55:-.45:S.play.fl?S.old?-1.5:-.35:0));
 /* on the green circle and tapped on time: nobody else has a chance at it. Mistimed, it is a normal ball */if(S.gold&&!(b.jq==2&&b.w&&b.w!=S.me)){if(b.w!=S.me||b.jq!=2)S.gold=0,S.lost=1}const kn=G.poss?0:S.kn||0;if(S.gold&&b.w!=S.me&&kn>.45&&d<2.6&&Math.random()<(kn-.35)*.62){S.gold=0;S.jm=1}if(S.gold&&b.w==S.me)return myCatch(b,c,d);if(S.gold){const W=b.w;W.x=lerp(W.x,b.tx,.7);W.y=lerp(W.y,b.ty,.7);for(const c of S.db)if(hyp(c.x-W.x,c.y-W.y)<1.9)c.stun=Math.max(c.stun||0,W==S.me?.2:.75);S.cst=b.how||'one';S.gt=.95;if(b.ty>=100){S.run=W;W.catch=1;return end('td',100,{how:'catch',gold:1})}return start(W,W==S.me?.6:.97)}
 if(Math.abs(b.tx)>HX||b.ty>110)return end('inc',0,{why:'Out of bounds'});
 if(S.me&&G.poss){if(u&&myPick(b,u,o))return}else if(u&&u.jq){const r=hyp(u.x-b.tx,u.y-b.ty);if(r<2.1+xp_('ball')*.16+(S.tk>0?.6:0)){u.catch=.6;if(u.jq==2&&r<Math.min(1.4+xp_('ball')*.14,o+.2+Math.max(0,xp_('ball'))*.1)+(S.tk>0?.8:0))return b.ty>=100?end('int',b.ty,{p:u}):runBack(u,'int');if(Math.random()<(u.jq==2?1:.85))return end('inc',0,{why:u.jq==2?'Perfect swat':'Swatted away',mine:1})}}
 const J=!G.poss&&b.jq>0?b.jq:0;
 // thrown straight at a defender: he is closer to it than your man, so it is his ball to drop
 if(!J&&c&&d<1&&d<o-.2&&!(c.fall>0)&&!S.jm){const pi=clamp(.80-d*.24+(ab(c,'hawk')?.12:0)-(ab(w,'jump')?.12:0)-(b.type=='bullet'?.08:0),0,.9)*(G.poss?c==S.me?.4:.62:1);if(Math.random()<pi)return b.ty>=100?end('int',b.ty,{p:c}):runBack(c,'int');if(Math.random()<.6){tip_(b,1);return end('inc',0,{why:'Almost picked off'})}}
 // laying out for it: full stretch, down where he lands
 if(b.how=='dive'&&o<=.75)b.how=S.cst='low';
 if(b.how=='dive'&&o<2.5+J*.25){const pc=(.80-(o-.75)*.26-(d<1.3?.24:0)+h*.1+J*.13)*(G.poss?.9:1);if(Math.random()<pc){w.x=lerp(w.x,b.tx,.6);w.y=lerp(w.y,b.ty,.6);S.run=w;w.catch=.42;w.fall=9;emit('catch',{keep:0,how:'dive'});S.how='catch';if(b.ty>=100)return end('td',100,{how:'catch',lay:1});return end('tackle',Math.max(w.y,b.ty),{p:null,lay:1,great:1})}w.fall=1.3;w.stun=1.1;return end('inc',0,{why:'Just out of reach'})}
 if(o>1.7+h*.12)return d<1.1&&Math.random()<(G.poss?.1:.2)?runBack(c,'int'):end('inc',0,{why:'Off target'});
 // a defender on the far side of the receiver is shielded from the ball
 let sh=0;if(d<2.2){const ax=c.x-w.x,ay=c.y-w.y,bx=b.tx-q.x,by=b.ty-q.y,l=hyp(ax,ay)*hyp(bx,by)||1;sh=(ax*bx+ay*by)/l}
 const lob=b.type=='lob';let p=d<1.9?.96-(1.9-d)*(sh>.35?.26:.44)*(lob?.85:1)+h*.1-(d<o?.12:0):b.type=='bullet'&&b.T<.45?.93:.985;p-=Math.max(0,o-.6)*.18;p+=J==2?(1-p)*.62:J?(1-p)*.25:!G.poss&&b.jq<0?-.05:0;if(b.how=='high'&&d<1.9)p+=.05;if(w.fire)p+=.10;if(w==S.me&&!G.poss){p-=(J?0:.16)+[.34,.05,0,0][S.tl_||0];if(!S.tl_)p=Math.min(p,.34)}if(!G.poss&&d<2.4)p-=S.X*KN.con;const jb=ab(w,'jump')&&d<1.9,sh_=ab(w,'sure');if(jb)p+=.17;if(sh_)p+=.07;if(!sh_)p-=S.wz==2?.055:S.wz==3?.03:S.wz==6&&b.T>1.35?.07:0;if(kn>.1&&w!=S.me)p-=d<2.8?kn*.36:kn*.14;
 if(Math.random()<p){if(jb||sh_&&d<1.6)abS(w);w.vx||(w.vx=0);const f=hyp(w.vx,w.vy)/w.spd,H=b.how,keep=H=='over'?.97:H=='toe'?.25:J==2&&f>.5?.95:f>.8&&o<.9?.84:.35;S.cst=H||'catch';if(J<2&&d<1.6&&Math.random()<.3)S.bob=.36;if(b.ty>=100){S.run=w;w.catch=1;return end('td',100,{how:'catch'})}return start(w,keep*(1-.7*Math.min(1,kn)))}
 tip_(b,d<1.9);const hk=ab(c,'hawk');return d<(hk?1.5:1)&&sh<.35&&Math.random()<(lob?.40:.30)*(hk?1.8:1)*(G.poss&&G.cs_&&G.cs_.take?1+.45*G.cs_.take:1)*(G.poss?c==S.me?.25:.45:1)?runBack(c,'int'):end('inc',0,{why:kn>.45&&d<2.8?'They jumped the route':d<1.9?'Broken up':'Dropped'});
}
let LDIF=-1;
const DIFN=['Rookie','Pro','All-Pro'],dif=()=>live2()?1:LDIF>=0?LDIF:typeof save!='undefined'&&save&&save.dif!==undefined?save.dif:DIF0;let DIF0=1;
// the other coach keeps notes: what you call a lot, he starts to expect
// they lean toward what you keep doing, so the opposite catches them flat
const kd_=k=>k=='Run'?0:k=='Short'||k=='Medium'||k=='Deep'?1:-1;
function foolish(P){const t=G.tend||{},a=t.Run||0,b=(t.Short||0)+(t.Medium||0)+(t.Deep||0),k=kd_(P.k);return a+b>2&&(k==1&&a>b*2.2||k==0&&b>a*4.5||P.k=='Deep'&&(t.Short||0)>(a+b)*.55)}
const seenN=P=>(G.last5||[]).filter(x=>x==P.n).length;
function note(P){const t=G.tend=G.tend||{},h=G.last5=G.last5||[];for(const k in t)t[k]*=.86;t[P.k]=(t[P.k]||0)+1;const n=h.filter(x=>x==P.n).length;h.push(P.n);if(h.length>5)h.shift();return n}
// The other sideline keeps a book on you. Every play you call goes in it, plays that work are underlined, and pages fade when you stop using them.
const bkFam=P=>P.rpo?'RPO':P.fl||P.tp!==undefined?'Trick':P.run!==undefined&&P.k=='Run'?(P.run<-1?'RunL':P.run>1?'RunR':'RunM'):P.k;
function bkHeat(P){const b=G.book;if(!b||!P)return 0;return clamp(((b.p[P.n]||0)-.38)*.95+((b.f[bkFam(P)]||0)-.9)*.3,0,1.15)}
function bkNote(e){const P=S.play;if(G.poss||G.pat||S.ko||!P||P.fk||P.snk||S.pen||S.me&&G.cr||!(e.type=='td'||e.type=='tackle'||e.type=='oob'||e.type=='inc'||e.type=='sack'||e.type=='int'))return;const b=G.book=G.book||{p:{},f:{},w:{}},y=e.type=='td'?Math.max(14,100-G.los):e.type=='inc'||e.type=='int'?0:(e.y===undefined?G.los:e.y)-G.los,f=bkFam(P);for(const k in b.p)b.p[k]*=.86;for(const k in b.f)b.f[k]*=.84;const iv=1-.38*Math.min(1.3,G.cs_&&G.cs_.inv||0);b.p[P.n]=(b.p[P.n]||0)+clamp(.34+y/34,.2,.75)*iv;b.f[f]=(b.f[f]||0)+clamp(.24+y/50,.14,.5);if(y>4&&S.ball&&S.ball.w)b.w[P.n]=S.ball.w.i}
// what it buys them: a quicker first step, a man sitting on the route that keeps hurting them, linebackers who go before the handoff
function bkSnap(P){S.kn=0;if(G.poss||G.pat||P.fk||P.snk)return;const K=S.kn=bkHeat(P)*(live2()?.85:lerp(.75,1.1,S.de||0));if(P.tp!==undefined||P.rpo)S.kn=Math.max(K,P.rpo?.2:.3);if(K<.1)return;S.lag*=lerp(1,.38,Math.min(1,K));for(const d of S.dl)d.beat-=K*(P.k=='Run'?.35:.7);for(const d of S.db)d.spd*=1+(P.k=='Run'?.045:.13)*K;
 if(P.k=='Run'){for(const d of S.db)if(d.role=='lb'||d.role=='s'&&K>.5)d.vx+=clamp((P.run||0)-d.x,-1,1)*2.2*K,d.vy-=(d.role=='s'?3:1.2)*K;return}
 const I=S.wr.map((w,i)=>i).filter(i=>S.wr[i].role!='rb'&&!(P.tp!==undefined&&i==1&&!S.tq)),h_=G.book.w[P.n];I.sort((x,y)=>(y==h_)-(x==h_)||Math.random()-.5);let k=K*4.4;for(const i of I){if(k<=0||k<1&&Math.random()>k)break;k--;const w=S.wr[i];if(!w||S.db.some(d=>d.m==i&&!d.rush))continue;let n=null,m=1e9;for(const d of S.db){if(d.rush||d.jmp||d.m!==undefined||d==S.u&&live2())continue;const r=hyp(d.x-w.x,(d.y-w.y)*.5);if(r<m){m=r;n=d}}if(n){n.jmp=1;n.m=i;n.z=null;n.bite=0}}}
function snap(){const P=S.play;S.t=0;S.read=0;if(typeof rwKeep=='function')rwKeep();
 if(refsOn()){const R=Math.random(),k=pace();if(R<(G.poss?.022:.009)*k&&flagOn('False start','o',{y:5,x:rnd(-3,3),fy:G.los})){S.ph='pass';for(const p of S.all)p.vx=p.vy=0;return end('pen',G.los,{})}
  if(R>1-(G.poss?.012:.05)*k&&S.dl.some(d=>!d.gone)&&flagOn('Offside','d',{y:5,free:1,x:rnd(-3,3),fy:G.los})){const d=S.dl.filter(d=>!d.gone)[0];d.y-=.9;d.beat-=.7}}
if(!G.poss&&!live2()&&!G.pat){const f=foolish(P),n=note(P);if(f&&!n){S.lag*=1.3;S.dl.forEach(d=>d.beat+=.25);emit('fool')}if(n&&Math.random()<.3+n*.25+S.de*.2){S.read=1;S.lag*=.62;S.dl.forEach(d=>d.beat-=.35);emit('knew')}}
 // against a real person, a drawn or changed play works best as a surprise: from the third time on, the defense reads it quicker
 if(!G.poss&&live2()&&(P.my||P.hi!==undefined)){const c=MP.pc=MP.pc||{},k=!P.r?(P.t||'')+Math.round((P.run||P.qx||0)/4):P.f+P.r.map(r=>r[r.length-1].map(v=>Math.round(v/5))),n=c[k]=(c[k]||0)+1;if(n>2){S.lag*=Math.max(.4,1-.2*(n-2));S.dl.forEach(d=>d.beat-=.12*Math.min(3,n-2));if(typeof pop=='function')pop('They know this one')}}
 if(P.fl||P.tp!==undefined){const o=live2()?MP:G,n=o.trk=(o.trk||0)+1;S.old=n>1?1:0;if(n>1){S.lag*=.45;S.dl.forEach(d=>d.beat-=P.fl?1.7:.95)}else S.dl.forEach(d=>d.beat+=P.fl?-.25:-.2)}else S.old=0;if(P.fl)S.qy=G.los-5;bkSnap(P);
 if(P.pa){const k=(S.old?.12:P.fl?.72:P.tp!==undefined?.5:1)*(S.kn>.1?Math.max(.1,1-S.kn):1)*(G.poss?(S.guess=='pass'?.25:.6):lerp(1.05,.55,S.de)*(S.read?.4:1));for(const d of S.db)if(d!=S.u&&!d.rush&&(d.role=='lb'||d.role=='s'&&Math.random()<(P.fl?.25:.5))){d.bite=k*(d.role=='s'?.6:1);d.bx=d.x*.5;d.by=G.los+(d.role=='s'?9:1.2)}}
 for(const p of S.all)p.vx=p.vy=0;S.qb.tx=0;if(P.rpo)rpoSnap(P);else if(P.run!==undefined){S.ph='hand';S.rb=1;S.qb.tx=P.by>=0?0:S.wr[1].x*.45}else S.ph='pass';if(P.st){S.qb.arm=.3;S.db.forEach(d=>d.rd=1.0+rnd(.3,.6))}if(P.fk){if(fooled()){for(const d of S.db)if(!d.rush&&d.role!='cb'&&!d.deep){d.bite=P.fk=='punt'?1.0:1.2;d.bx=d.x*.6;d.by=G.los+.8}S.lag*=1.25}if(live2())MP.fk=1;else G.fku=(G.fku||0)+1}
 if((G.poss||live2())&&S.guess&&!P.rpo){const right=(S.guess=='run')==(P.run!==undefined);S.gr=right?1:-1;if(right){S.lag*=.55;S.dl.forEach(d=>d.beat-=.6)}else{S.lag*=1.45;S.db.slice(3,5).forEach(d=>d.stun=.55)}}else S.gr=0;emit('snap');if(P.qbd){S.pump=0;scramble();S.sv={x:clamp((P.qx||0)/9,-.8,.8),y:P.opt?.42:P.qx?.75:1};if(P.opt)S.mate=S.wr[1]}}
// ---- quarterback on the move ----
// who has it on a flea flicker or a halfback pass; nobody can throw until the passer really has the ball
const flBusy=()=>S.ph=='pass'&&!!S.play&&(!!S.play.fl&&S.t<FT[3]+.04||S.play.tp!==undefined&&!(S.got&&S.t>S.got+.14));
// RPO: the quarterback rides the runner's belly while you read the ringed linebacker. Hold the ball by aiming, or let it go
const MESH=1.42;
// flea flicker: handoff, plant and turn, toss, catch (seconds after the snap)
const FT=[.56,1.14,1.50,1.90];
function rpoSnap(P){S.ph='pass';S.mesh=1;S.qy=G.los-5;S.type='bullet';const a=P.run>0?4:3,d=S.key=S.db[a],e=S.db[7-a];S.kup=Math.random()<.5;S.dl.forEach(d=>d.beat+=.35);for(const x of[d,e]){if(x.rush||x==S.u&&(G.poss||live2()))continue;if(x==e||S.kup){x.bite=x==e?.45:1.5;x.bx=x==e?x.x*.7:P.run;x.by=G.los+(x==e?2:.9);if(x!=e)x.rd=.01}else{x.rd=2.6;let c=null,m=99;for(const w of S.wr){if(w.role=='rb')continue;const q=lead(w,1.25),r=hyp(q.x-x.x,q.y-x.y);if(r<m){m=r;c=q}}x.bite=1.9;x.bx=c?lerp(x.x,c.x,.8):x.x;x.by=clamp(c?c.y+.6:0,G.los+6,G.los+11)}}if(d.rush)S.kup=1;const sf=S.db[5];if(S.kup){S.lag*=1.9;S.db.slice(0,3).forEach(c=>{if(!c.rush&&!(c==S.u&&(G.poss||live2()))){c.bite=.5;c.bx=c.x;c.by=c.y-.6}});if(!sf.rush){sf.rd=1.7;sf.bite=.9;sf.bx=sf.x*.7;sf.by=sf.y-3}}else{S.lag*=.38;sf.rd=2.3;S.db.slice(0,3).forEach(c=>c.rd=2.1)}if(G.poss)S.keep=Math.random()<.45}
function rpoGive(){if(!S.mesh||S.ph!='pass')return;const w=S.wr[1];S.mesh=0;S.rb=1;S.aim=null;S.lk=0;S.lock=0;S.pf={t:S.t,d:.12};if(!G.poss)S.rd_=S.kup?-1:1;start(w,1);w.catch=0;S.grace=.05}
// pitching it back: the option, and the hook and ladder
function pitchOk(){const P=S.play,w=S.mate;if(!P||S.pit||!w||w.fall>0||w.gone||S.wrap&&(P.opt||S.wrap.n>1))return null;const c=P.opt?S.ph=='pass'&&S.scr||S.ph=='run'&&S.run==S.qb?S.qb:null:P.lad&&S.ph=='run'&&S.run&&S.run!=w&&S.run!=S.qb?S.run:null;return c&&w.y<=c.y+.5&&hyp(w.x-c.x,w.y-c.y)<9?c:null}
function pitch(){const c=pitchOk();if(!c)return 0;const w=S.mate,L=G.los;S.pit=1;S.pf={t:S.t,d:.3,c};for(const d of S.def)if(d.wr){d.wr=0;d.push=0;d.stun=.55}S.wrap=null;S.scr=0;S.stiff=null;let n=9;for(const d of S.def)if(!(d.fall>0)){n=Math.min(n,hyp(d.x-w.x,d.y-w.y));if(hyp(d.x-c.x,d.y-c.y)<2.9&&!d.stun)d.stun=.75}if(n<1.15&&Math.random()<.4){S.rb=0;fumble(w,0,-1);return 1}S.run=w;S.ph='run';S.rb=w.y<L?1:0;S.grace=.22;S.think=0;S.steer=0;w.catch=.24;S.cst='';if(live2())pickNear(w.x,w.y+4);emit('pitch',{});return 1}
function scramble(){const q=S.qb;if(S.mesh)return rpoGive();if(flBusy())return;if(G.poss&&S.cbT!==undefined)return;if(S.ph!='pass'||S.scr)return;S.scr=1;S.smx=S.qb.y;S.gvb=0;if(S.play.qbd)for(const d of S.dl)d.beat+=1.2;S.sct=S.t;S.aim=null;S.tell=null;q.spd=G.poss?lerp(7,8,S.oe):7.6+up('legs')*.25;if(ab(q,'escape'))q.spd*=1.09;for(const d of S.dl)d.beat=Math.min(d.beat,S.t+rnd(.8,1.9));emit('scr')}
function throwRun(w){const q=S.qb;if(S.ph!='pass'||!S.scr||q.y>G.los)return;const d=hyp(w.x-q.x,w.y-q.y);S.type=d<13?'bullet':d<28?'touch':'lob';const c=lead(w,airT(d));S.qy=q.y;q.tx=q.x;S.scr=0;throwTo({x:clamp(c.x,-HX+.4,HX-.4),y:Math.min(c.y,109)},.55+d*.032*(pressure()<2.5?1.5:1))}
// he turns it up the middle: the line stops protecting and opens a lane, so a man who is still blocked can only reach for him
function gutRun(){const q=S.qb,v=S.sv,L=G.los;if(G.poss||!v)return;if(S.gut){if(v.y<-.2||Math.abs(q.x)>6.2)S.gut=0;return}
 if(v.y<.35||Math.abs(q.x)>4.6||q.y<L-9.5)return;S.gut=1;S.gx=clamp(q.x+v.x/v.y*Math.max(0,L-q.y)*.6,-3.6,3.6);for(const d of S.dl){d.gb=0;if(d.ol&&S.t<d.beat)d.beat=Math.max(d.beat,S.t+rnd(1,1.8)-S.de*.35+up('line')*.05)}}
function qbSlide(){const q=S.run;if(S.ph!='run'||q!=S.qb)return;const v=hyp(q.vx,q.vy);if(v>.5&&q.vy>0){const k=clamp(v,4.5,7.6)/v;q.vx*=k;q.vy*=k}end('tackle',q.y,{p:null,slide:1})}
function aiScr(dt){const q=S.qb;S.think=(S.think||0)-dt;if(S.think>0)return;S.think=.14;let bv=-99,bs=0;for(const s of[-1,-.5,0,.5,1]){const x=q.x+s*5,y=q.y+4*(1-.5*Math.abs(s));let m=9;for(const d of S.def){if(d.fall||d.stun>0||engaged(d)&&d.push)continue;m=Math.min(m,hyp(d.x+d.vx*.3-x,d.y+d.vy*.3-y))}const v=Math.min(m,5)-(Math.abs(x)>HX-1.5?5:0)-Math.abs(s)*.4;if(v>bv){bv=v;bs=s}}S.sv={x:bs,y:1-.55*Math.abs(bs)}}
const slide=d=>{if(S.ph=='pass')S.qb.tx=clamp(S.qb.x+d*3.2,-8,8)};
// Your runner can juke and truck as often as he likes. Each one is a contest a defender can win, and
// moves strung together get weaker until he has caught his breath.
const freeMoves=()=>!G.poss||S.ph=='ret';
function spend(){if(!freeMoves()){if(S.moves<1)return 0;S.moves--}S.ft=S.fat||0;S.fat=Math.min(3.2,S.ft+1);S.mid=(S.mid||0)+1;return 1}
function beat(d,k){if(d.jid===S.mid)return d.jr;const vl=onLane()?-.05:0;const sq=S.spin&&k?.10:0;const p=power(S.run)-.7,m=(HEFT[d.role]||1)-.9,t=S.ft||0,you=d==S.u&&(G.poss||MP)?.07+xp_('tk')*.035:0,lv=G.poss?0:(S.de||0)*.10;
 const c=clamp(k?.56+p*.10+up('juke')*.05*(G.poss?0:1)-t*.21-you-lv-sq+vl:.55+p*.42-m*.55-t*.21-you-lv+vl,.04,.86);d.jid=S.mid;return d.jr=Math.random()<c?1:0}
function move(k){if(S.ph!='run'||S.burst>0||S.mcd>0||!spend())return;let sp=0;S.hurd=0;if(k==2){sp=1;let n=null,m=6;for(const d of S.def){const r=hyp(d.x-S.run.x,d.y-S.run.y);if(!d.fall&&r<m){m=r;n=d}}k=Math.abs(S.steer||0)>.35?Math.sign(S.steer):n&&n.x>S.run.x?-1:1}S.spin=sp;S.mcd=sp?.95:k?.46:.72;if(S.wrap){const p=clamp(.10+sp*.13-(G.poss?.05:0)+power(S.run)*.15-(S.wrap.n-1)*.16+(k?0:.04)-(S.ft||0)*.05,.02,.5);if(Math.random()>p){S.wrap.t-=.05;emit('fight');return}free(S.run,!k)}S.safe=sp?.22:k?.26:.34;S.burst=sp?.30:k?.24:.36;S.dir=k;emit(k?'juke':'truck',{sp});
 if(!k&&!S.run.wr&&hyp(S.run.vx,S.run.vy)>6){let n=null,m=2.9;for(const d of S.db){const dy=d.y-S.run.y,r=hyp(d.x-S.run.x,dy);if(!d.fall&&!d.stun&&dy>.7&&Math.abs(d.x-S.run.x)<1.1&&r<m){m=r;n=d}}if(n&&Math.random()<.45&&beat(n,0)){S.hurd=1;S.safe=S.burst=.46;n.low=1;emit('hurdle')}}
 // a good juke freezes the man in front of him; a bad one he reads
 if(k){let n=null,m=2.4;for(const d of S.def){const r=hyp(d.x-S.run.x,d.y-S.run.y);if(!d.stun&&r<m){m=r;n=d}}if(n&&beat(n,k))n.stun=sp?.5:.6}}
// ---- your defender ----
function pickNear(x,y){if(S.me)return;let n=null,m=1e9;for(const d of S.db){if(d.stun>0||d.fall>0)continue;const r=hyp(d.x-x,d.y-y);if(r<m){m=r;n=d}}if(n)S.u=n}
function swap(){if(S.me)return;if(G.poss==0&&!live2()||!S.u||S.ph=='ret'||S.ph=='dead')return;if(S.ph=='loose')return pickNear(S.loose.x,S.loose.y);if(S.ph=='air')return pickNear(S.ball.tx,S.ball.ty);if(S.ph=='run'){const o=S.u;let n=null,m=1e9;for(const d of S.def){if(d==o||d.stun>0||d.fall>0)continue;const r=hyp(d.x-S.run.x,d.y-S.run.y-2);if(r<m){m=r;n=d}}if(n)S.u=n;return}const o=[...S.db,...S.dl];S.u=o[(o.indexOf(S.u)+1)%o.length]}
function action(){const u=S.u;if(!u||S.ko&&S.ph=='air'||u.fall>0||u.stun>0&&S.ph!='ret')return;
 if(S.ph=='ret'){if(S.burst>0||S.mcd>0||!spend())return;const k=S.joy&&Math.abs(S.joy.x)>.35?Math.sign(S.joy.x):0;S.mcd=k?.46:.72;S.safe=k?.28:.36;S.burst=k?.24:.36;S.dir=k;emit(k?'juke':'truck');return}
 if(S.ph=='air'){if(u.leap>0||u.jq)return;const e=Math.abs(S.ball.T-S.ball.t-(typeof subT=='function'&&!live2()?subT():0)-.2),w=S.tk>0?1.6:1;u.jq=e<(S.me?.085:.1)*w?2:e<.27*w?1:0;u.leap=.42;S.jumped=u.jq;emit('leap',{q:u.jq});{const w=S.ball.w,rem=S.ball.T-S.ball.t;if(!u.jq&&w&&rem>.42&&hyp(w.x-u.x,w.y-u.y)<1.6&&Math.random()<.6)flagOn('Pass interference','d',{spot:S.ball.ty,first:1,x:w.x,fy:w.y,you:1})}return}
 if(S.ph=='run'){if(!u.dive){u.dive=.32;const R=S.run,dx=R.x+R.vx*.18-u.x,dy=R.y+R.vy*.18-u.y,l=hyp(dx,dy)||1;u.dx=dx/l;u.dy=dy/l;emit('juke')}return}
 if(S.ph!='pass'&&S.ph!='hand')return;
 if(u.role=='dl'||u.rush){if(u.hit&&S.t<u.beat){const j=S.joy&&Math.abs(S.joy.x)>.3?Math.sign(S.joy.x):0;if(j==S.gap){u.beat=S.t;u.x+=S.gap*.7;u.hot=1;const o=u.ol;if(o)o.stun=.7;emit('shed')}else{u.beat+=j?.3:-.12-up('rush')*.08;emit('shove')}S.gapT=rnd(.5,.9);S.gap=rnd()<.5?-1:1}}
 else if(!(S.me&&u.role=='cb')){u.rush=1;u.beat=0;u.hit=1;emit('juke')}}
const engaged=d=>d.ol&&S.t<d.beat;
// ---- computer ball carrier and quarterback ----
function aiRun(dt){const R=S.run;S.think-=dt;if(S.think<0){S.think=.16;let bv=-1e9,bs=0;for(const s of[-.9,-.45,0,.45,.9]){const x=R.x+s*6,y=R.y+5.5*(1-.35*Math.abs(s));let m=9;for(const d of S.def){if(d.stun>0||d.fall>0)continue;m=Math.min(m,hyp(d.x+d.vx*.35-x,d.y+d.vy*.35-y))}const v=Math.min(m,5)-Math.abs(s)*.8-(Math.abs(x)>HX-1.5?4:0);if(v>bv){bv=v;bs=s}}S.steer=bs}
 for(const d of S.def)if(!d.stun&&!d.fall&&hyp(d.x-R.x,d.y-R.y)<2&&Math.random()<dt*(.7+S.oe*1.1))move(Math.random()<.25?0:d.x>R.x?-1:1)}
function aiQB(dt){if(S.scr)return aiScr(dt);if(S.t<1.35)return;if(S.rn===undefined){S.rn=Math.random()<lerp(.08,.17,S.oe)?rnd(1.4,2.2):9;S.pt=rnd(1.35,2.7)}if(!S.tell&&S.rn<9){if(S.t>S.rn)scramble();return}if(S.tell){const q=S.qb,k=S.tell;k.t-=dt;S.type=k.ty;const T=airT(hyp(k.w.x-q.x,k.w.y-q.y)),c=lead(k.w,T);k.x=clamp(c.x,-HX+.5,HX-.5);k.y=Math.min(c.y,109);if(k.t<=0){S.tell=null;throwTo(k,lerp(.9,.25,S.oe)+hyp(k.x-q.x,k.y-q.y)*.014)}return}
 S.qbT-=dt;if(S.t<1||S.qbT>0)return;S.qbT=.12;const q=S.qb;let b=null,bv=-9;
 for(const w of S.cbT!==undefined?[S.wr[S.cbT]]:S.wr)for(const ty of['bullet','touch','lob']){S.type=ty;const T=airT(hyp(w.x-q.x,w.y-q.y)),c=lead(w,T);if(c.y<q.y+3||c.y>109||Math.abs(c.x)>HX-.4)continue;let m=9;for(const d of S.db){if(d.rush)continue;const k=Math.max(0,T-S.lag);m=Math.min(m,hyp(d.x+d.vx*.4-c.x,d.y+d.vy*.4-c.y)-k*d.spd*.42)}
  if(ty=='bullet')for(const d of S.db){const l=hyp(c.x-q.x,c.y-q.y),k=((d.x-q.x)*(c.x-q.x)+(d.y-q.y)*(c.y-q.y))/(l*l);if(k>.3&&k<.92&&hyp(q.x+(c.x-q.x)*k-d.x,q.y+(c.y-q.y)*k-d.y)<1)m-=2}
  const v=Math.min(m,4)*1.25+Math.min(18,c.y-G.los)*.05;if(v>bv){bv=v;b={x:c.x,y:c.y,ty,m,w}}}
 const n=pressure(),late=S.t>lerp(3.4,2.9,S.oe);
 if(G.cr&&n<3.6&&S.t>1&&Math.random()<lerp(.30,.55,S.oe)){if(b&&b.m>1.6){S.tell={w:b.w,ty:'bullet',t:.16,x:b.x,y:b.y};return}if(S.cbT===undefined&&Math.random()<.5){S.type='touch';throwTo({x:q.x<0?-HX-3:HX+3,y:q.y+14});return}}
 if((n<3.1&&(!b||b.m<2.6)||S.t>2.4&&(!b||b.m<2))&&Math.random()<lerp(.10,.30,S.oe))return scramble();
 if(S.cbT!==undefined&&b){if(S.t>S.ct&&(b.m>1.1||S.t>S.ct+1))S.tell={w:b.w,ty:b.ty,t:lerp(.6,.36,S.oe)-S.X*KN.tell,x:b.x,y:b.y};return}
 if(b&&S.t<S.pt&&b.m<3.3&&n>2.4)return;
 if(b&&(b.m>lerp(2.4,1.8,S.oe)&&S.t>1.2||late&&b.m>.9||n<1.9&&Math.random()<.35+S.oe*.3)){S.tell={w:b.w,ty:b.ty,t:lerp(.7,.4,S.oe)-S.X*KN.tell,x:b.x,y:b.y}}
 else if((n<2.7||late)&&(!b||b.m<1.7)&&Math.random()<lerp(.07,.24,S.oe))scramble();
 else if(S.t>4.4||late&&Math.random()<.05){S.type='touch';throwTo({x:q.x<0?-HX-3:HX+3,y:q.y+14})}
 else if(n<2.4&&Math.random()<.3)slide(Math.random()<.5?-1:1)}
function away(){for(const d of S.def)if(d.gone){d.x=60;d.y=-62;d.vx=d.vy=0;d.stun=9;d.fall=0;d.rush=0;d.beat=99}}
// after a score, the scorer's team runs to him instead of stopping where they stand
const cele=p=>S.ph=='dead'&&S.res&&(S.res.type=='td'?!p.team:S.res.td&&p.team)&&!G.pat&&S.dt>.2&&p!=S.run;
function step(dt){step_(dt);if(G.nd)away()}
function step_(dt){
 S.t+=dt;if(S.ph!='dead'&&S.ph!='kick'&&S.ph!='pre'&&!G.ot&&!G.pat)G.clock=Math.max(0,G.clock-dt);
 if(G.poss==1&&S.ph=='pass')aiQB(dt); // may throw, so it runs before the ball is read
 const q=S.qb,b=S.ball,L=G.los,u=S.u;let R=S.run;
 for(const p of S.all){for(const k of['stun','arm','catch','leap','bite','jam'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt);if(p.fall>0&&p.fall<9)p.fall=Math.max(0,p.fall-dt)}
 if(live2_())for(const d of S.def)if(d.fall>0&&d.fall<9&&d!=R)skid(d,dt);
 if(S.tk>0)S.tk-=dt;if(S.u&&(S.gapT-=dt)<0){S.gapT=rnd(.6,1.1);S.gap=-S.gap}
 if(S.ph=='ret'||S.ph=='loose')return chaos(dt);
 if(S.ko&&(S.ph=='air'||S.ph=='run')){koStep(dt);return apart(S.run,null)}
 if(S.ph=='kick')return kicking(dt);
 if(S.ph=='pass'&&S.scr){const v=S.sv||{x:0,y:.9};S.sv=v;gutRun();{// he can run any way he likes. Giving ground costs him speed, and it tells the front to hold its shape instead of chasing (see the spy below)
  S.smx=Math.max(S.smx===undefined?q.y:S.smx,q.y);if(q.y<S.smx-1.5)S.gvb=1;go(q,q.x+v.x*6,q.y+v.y*6,q.spd*Math.min(1,hyp(v.x,v.y)*1.1)*(v.y<-.2?.86:1),dt,24);if(q.y<-9.5)return end('sack',Math.min(0,q.y))}if(Math.abs(q.x)>HX)return end('oob',q.y);
  if(q.y>L-.2&&S.play.snk&&!S.sfd){S.sfd=1;if(Math.random()<.09+S.de*.12+(S.call=='stuff'?.16:0)){let n=null,m=2.6;for(const d of S.def){const r=hyp(d.x-q.x,d.y-q.y);if(!d.gone&&!(d.fall>0)&&r<m){m=r;n=d}}if(n)return end('tackle',q.y+rnd(-.1,.7),{p:n})}}
  if(q.y>L+.3){S.ph='run';S.run=q;S.rb=0;S.grace=.12;S.think=0;q.catch=0;if(G.poss||live2())pickNear(q.x,q.y+3);emit('cross')}}
 else if(q==R);
 else if(S.ph=='pass'&&S.play.tp!==undefined&&!(S.got&&S.t>S.got+1.6)){const h=S.wr[1];if(!S.got){go(q,h.x+.4*Math.sign(q.x-h.x||1),h.y+.2,8,dt,34);if(hyp(q.x-h.x,q.y-h.y)<1.05||S.t>2.4){S.got=S.t;S.pf={t:S.t,d:.14};q.tx=S.play.roll||0}}else go(q,q.tx,S.qy,6.6,dt,28)}
 else if(S.ph=='pass'||S.ph=='air')go(q,q.tx,S.qy,S.t<1.1?5.4:4.6,dt,30);else if(S.ph=='hand')go(q,q.tx,L-5,3,dt);else go(q,q.x,q.y,0,dt);
 if(R&&S.ph=='run'||S.ph=='hand'&&S.t>.1)assign(R||S.wr[1]);
 if(S.mesh&&S.t>MESH){if(G.poss&&S.keep||S.aim&&!G.poss){S.mesh=0;S.pl=S.t;if(!G.poss)S.rd_=S.kup?1:-1}else if(S.ph=='pass'){rpoGive();R=S.run}}
 if(S.play.lad&&!S.pit&&(S.ph=='run'&&R&&R!=q||S.ph=='air'&&b&&b.w)&&!S.mate){const c=S.ph=='air'?{x:b.tx,y:b.ty}:R,t=S.ph=='air'?b.w:R;let m=22;for(const w of S.wr)if(w!=t&&!(w.fall>0)){const r=hyp(w.x-c.x,w.y-c.y);if(r<m){m=r;S.mate=w}}}
 for(const w of S.wr){if(w==R&&S.ph!='dead')continue;
  if(w==S.mate&&S.ph=='air'&&S.play.lad&&w!=b.w){go(w,clamp(b.tx+(Math.sign(w.x-b.tx)||1)*2.6,-HX+.8,HX-.8),b.ty-2.2,w.spd*1.08,dt,30);continue}
  if(w==S.mate&&!S.pit&&(S.ph=='pass'&&S.scr||S.ph=='run'&&R)){const c=S.play.opt?q:R,sd=S.play.opt?Math.sign(S.play.qx||1):Math.sign(w.x-c.x)||1;go(w,clamp(c.x+sd*(S.play.opt?4:2.4),-HX+.8,HX-.8),c.y-(S.play.opt?1.5:1.7),w.spd*1.1,dt,30);continue}
  if(S.mesh&&w.i==1&&S.ph=='pass'){const s=S.play.run>0?1:-1,u=clamp((S.t-.40)/(MESH-.40),0,1);if(S.t<.40)go(w,q.x-s*.80,q.y+.55,5.6,dt,30);else go(w,q.x+s*lerp(-.80,.62,u),q.y+lerp(.62,.86,u),3.2,dt,24);continue}
  if(S.play.tp!==undefined&&w.i==1&&S.ph=='pass'&&!(S.got&&S.t>S.got+.25)){go(w,w.x,w.y,0,dt);continue}
  if(w.role=='rb'&&S.ph=='hand'&&S.play.by>=0){go(w,q.x,q.y+.6,w.spd*1.03,dt,34);if(hyp(w.x-q.x,w.y-q.y)<1.05||S.t>2.6){S.pf={t:S.t,d:.11};start(w,1);w.catch=0;S.grace=.05;for(const d of S.db)d.rd=S.t+(d.role=='cb'?rnd(.35,.6):rnd(.55,.95))}}
  else if(S.play.fl&&w.i==1&&S.ph=='pass'){const s=w.x0<0?-1:1;if(S.t<FT[0])go(w,q.x+s*.45,q.y+.62,6,dt,30);else if(S.t<FT[1])go(w,s*.7,L-2.1,6.2,dt,26);else if(S.t<FT[3])go(w,w.x,w.y,0,dt,26);else go(w,s*2.3,L-3.4,4.5,dt,22);if(S.t>FT[0])S.qy=L-7.7}
  else if(w.role=='rb'&&S.ph=='hand'){const D=S.play.draw?1:.42;if(S.t<D*.6)go(w,w.x,w.y,0,dt);else go(w,q.x+(S.play.run>0?-.5:.5),q.y+.2,6,dt,30);if(S.t>D){S.pf={t:S.t,d:.11};start(w,.9);w.catch=0;S.grace=.05}}
  else if(S.ph=='hand'&&w.bt)go(w,lerp(w.bt.x,S.wr[1].x,.2),w.bt.y-.5,w.spd,dt,24);
  else if(S.ph=='pass'&&S.play.led&&w.i==1&&S.scr){const t=S.db[S.gx>0?4:3];go(w,lerp(t.x,q.x,.25),Math.min(t.y-.7,Math.max(q.y+2.6,L-1)),w.spd,dt,30);w.blk=t}
  else if(S.ph=='pass'&&w==S.me&&!G.poss)wrMove(w,dt);
  else if(S.ph=='pass'||S.ph=='hand')route(w,dt);
  else if(S.ph=='air'){if(w==b.w&&w==S.me&&S.joy)go(w,clamp(w.x+S.joy.x*6,-HX+.3,HX-.3),Math.min(w.y+S.joy.y*6,109.6),w.spd*1.08*hyp(S.joy.x,S.joy.y),dt,30),reachBall(w,dt);else if(w==b.w){const d=hyp(b.tx-w.x,b.ty-w.y),tl=Math.max(.08,b.T-b.t);go(w,b.tx,b.ty,Math.min(w.spd*1.06,d/tl+.6),dt,34)}else route(w,dt)}
  else if(R&&S.ph=='run'){const t=w.bt;if(t){go(w,lerp(t.x,R.x,.32),lerp(t.y-.5,R.y,.22),w.spd*1.04,dt,26);w.blk=t}else go(w,w.x,w.y+4,w.spd*.7,dt)}
  else if(!cele(w))go(w,w.x,w.y,0,dt)}
 R=S.run; // a handoff may just have happened
 // ---- lines ----
 const live=S.ph=='pass'||S.ph=='air'||S.ph=='hand',runBlk=S.ph=='run'&&(S.rb||S.gut),gut=S.gut&&S.ph=='pass';
 for(const o of S.ol)o.push=0;
 for(const d of[...S.dl,...S.db.filter(d=>d.rush)]){const ol=d.ol||(d==S.db[3]?S.ol[2]:null);
  if(runBlk){if(d.ol){if(engaged(d)){const rx=clamp(R.x-d.x,-1,1);d.x+=((Math.abs(R.x-d.x)<1.5&&R.y<d.y+.5?-Math.sign(R.x-d.x||1)*.55:rx*(G.poss?.3:lerp(.25,.6,S.de))))*dt;d.y+=(G.poss?.8:lerp(1.15,.75,S.de))*dt;d.vx=d.vy=0;d.push=1;go(ol,d.x-rx*.2,d.y-1.02,5.5,dt,30);ol.push=1}else d.push=0}continue}
  if(!live){d.push=0;continue}
  const dx=q.x-d.x,dy=q.y-d.y,r=hyp(dx,dy)||1;
  if(d==u&&S.joy&&!(ol&&S.t<d.beat&&d.hit)){go(d,d.x+S.joy.x*6,d.y+S.joy.y*6,d.spd*1.06,dt,26);d.push=0}
  else if(d.rush&&d.y>L+1&&!d.hit)go(d,ol?ol.x:d.x*.9+1.5,L,d.spd,dt);
  else if(gut&&S.t<d.beat&&ol){d.hit=1;d.push=1;const s=Math.sign(d.x-S.gx)||1,w=Math.abs(d.x-S.gx);if(w<1.75)d.x+=s*lerp(1.75,1.25,S.de)*dt;d.y+=.45*dt;d.vx=d.vy=0;go(ol,d.x-s*.72,d.y-.72,6,dt,32);ol.push=1;
   if(r<1&&!d.gb&&q.y<L+.3){d.gb=1;if(Math.random()<lerp(.16,.30,S.de))return end('sack',q.y,{p:d});q.vx*=.72;q.vy*=.72}continue}
  else if(S.t<d.beat&&ol){d.hit=1;if(S.mesh||S.play.fl&&S.t<FT[1])d.y+=.75*dt;else{d.x+=dx/r*.85*dt;d.y+=dy/r*.85*dt}d.vx=d.vy=0;d.push=1}
  else{d.hit=1;d.push=0;go(d,q.x,q.y,d.spd,dt,13)}
  if(ol&&S.ph!='hand'||d.push&&ol){const k=S.t<d.beat?1.02:.5;go(ol,d.x+dx/r*k,d.y+dy/r*k,S.t<d.beat?5.5:2.4,dt,30);if(S.t<d.beat)ol.push=1}
  if(S.ph=='pass'&&r<1.05&&!(S.play.qbd&&ol&&S.t<d.beat))return end('sack',q.y,{p:d})}
 const free=S.ol[2];if(runBlk||S.ph=='hand'||gut){const t=free.bt||S.db[(gut?S.gx:S.play.run)>0?4:3];if(!free.push){const Q=R||(gut?q:S.wr[1]);go(free,lerp(t.x,Q.x,.25),lerp(t.y-.6,Q.y,.18),6,dt,24);free.blk=t}}
 for(const o of S.ol)if(!o.push&&!cele(o)&&!(o==free&&(runBlk||S.ph=='hand'||gut)))go(o,o.x,live?L-2.2:o.y+(runBlk?2:0),3,dt);
 // ---- coverage ----
 for(const d of S.db){if(d.fall>0)continue;if(d.stun>0){go(d,d.x+d.vx*.2,d.y+d.vy*.2,Math.min(3.4,hyp(d.vx,d.vy)*.55),dt,15);continue}if(d.rush&&live)continue;
  if(!live)continue;
  if(d==u&&S.joy){go(d,d.x+S.joy.x*6,d.y+S.joy.y*6,d.spd*(S.tk>0?1.22:1.07),dt,28);if(S.scr&&S.ph=='pass'&&hyp(d.x-q.x,d.y-q.y)<1.25)return end('sack',q.y,{p:d});continue}
  if(S.scr&&S.ph=='pass'&&(d.role=='lb'||q.y>L-2.6&&hyp(d.x-q.x,d.y-q.y)<13)&&S.t>S.sct+(gut?S.play.snk?.12:lerp(.45,.22,S.de)+(S.play.led?.2:0):lerp(1,.6,S.oe||0))){// one linebacker goes after him, the other stays in front and mirrors him, so running around never leaves the middle empty
   const late=S.t-S.sct>(S.gvb?.9:2.6),o=d.role!='lb'?null:S.db[d==S.db[3]?4:3],spy=late&&(o?!(o.fall>0||o.stun>0||o.rush)&&hyp(d.x-q.x,d.y-q.y)>=hyp(o.x-q.x,o.y-q.y):d.role=='s');go(d,q.x+q.vx*(spy?.42:.3),spy?Math.max(q.y+1.4,L+(d.role=='s'?5:.9)):late?q.y:Math.max(q.y+1.2,L+(gut?S.play.snk?.9:1.7:4.5)),d.spd*(late?1:.8),dt,16);if(hyp(d.x-q.x,d.y-q.y)<.95)return end('sack',q.y,{p:d});continue}
  if(d.bite>0&&S.ph=='pass'){go(d,d.bx,d.by,d.spd,dt,20);continue}
  if(S.ph=='hand'){if(S.play.by>=0){if(d.role!='cb')go(d,d.x-Math.sign(S.play.run)*3,Math.max(L+2.2,d.y-1),d.spd*.62,dt)}else if(S.play.st){if(S.t<.95)go(d,d.x,d.y+3,4.2,dt)}else if(S.t>.55&&(d.role=='lb'||S.call=='stuff'))go(d,S.wr[1].x+S.play.run*.4,L+1.5,d.spd*(G.poss?.4:.7),dt);else if(d.m!==undefined)go(d,S.wr[d.m].x,Math.max(d.y,L+3),3,dt);continue}
  if(S.ph=='air'){d.re-=dt;if(d.re<0){const r=hyp(b.tx-d.x,b.ty-d.y);if(r<d.spd*(b.T-b.t)+5){go(d,b.tx,b.ty+.5,d.spd*1.03,dt,22);continue}}}
  if(d.m!==undefined){const w=S.wr[d.m];if(S.call=='press'&&w!=S.me&&S.t<.9&&hyp(w.x-d.x,w.y-d.y)<1.7&&!w.jd){w.jam=.45;w.jd=1}
   (d.q=d.q||[]).push([w.x,w.y,w.vx,w.vy]);const n=Math.round(Math.max(.03,S.lag*(d==S.mc&&S.me&&!G.poss?.72:1))/dt);while(d.q.length>n+1)d.q.shift();const g=d.q[0];
   if(d.y-g[1]>1.6&&S.t<2.2)go(d,g[0]*.96,g[1]+3,Math.max(2,g[3]*.93),dt,19);else go(d,g[0]+g[2]*.2,g[1]+g[3]*.25+.6,d.spd,dt,19)}
  else if(d.z){const[zx,zy,zr]=d.z;let tx=zx,ty=zy,bd=zr;for(const w of S.wr){const r=hyp(w.x-zx,(w.y-zy)*(d.deep&&w.y>zy?.15:1));if(r<bd){bd=r;tx=lerp(zx,w.x,.72);ty=d.deep?Math.max(zy-2,w.y+2.2):lerp(zy,w.y,.6)}}go(d,tx,Math.min(ty,108),d.spd*(d.deep?1:.86),dt,17)}
 }
 if(S.ph=='air'){b.t+=dt;if(!b.how&&b.T-b.t<.66)howCatch(b);const k=Math.min(1,b.t/b.T);b.x=lerp(b.x0,b.tx,k);b.y=lerp(b.y0,b.ty,k);b.z=b.z0+b.vz*b.t-5.35*b.t*b.t;if(b.dz){const e=clamp((b.t-b.t1)/(b.T-b.t1),0,1);b.z+=b.dz*e*e*(3-2*e)}
  if(k>.2&&k<.9)for(const d of S.db){const top=d.leap>0?3.3:2.45;if(b.z<top&&!d.tried&&!(d.stun>0||d.fall>0)&&hyp(d.x-b.x,d.y-b.y)<(d.leap>0?1.3:.75)){d.tried=1;d.catch=.4;const r=Math.random(),/* right into his hands, not just past his fingertips */sq=segD(d,b)<.42&&b.z>.5&&b.z<2.25;if(r<(d==S.me?.05:d.leap>0?.3:sq?(G.poss?.34:.52)+(ab(d,'hawk')?.14:0):.13))return runBack(d,'int');if(r<(d.leap>0?.95:.5)){tip_(b,1);return end('inc',0,{why:'Tipped away',mine:d==S.me?1:0})}}}
  if(k>=1)land()}
 else if(S.ph=='run')carry(dt);
 if(S.ph=='dead'){S.dt+=dt;{const b=S.ball,v=b&&b.dv;if(v&&S.res&&S.res.type=='inc'){v[2]-=10.7*dt;b.x+=v[0]*dt;b.y+=v[1]*dt;b.z+=v[2]*dt;if(b.z<.14){b.z=.14;v[2]=Math.abs(v[2])*.5;v[0]=v[0]*.6+rnd(-.9,.9);v[1]=v[1]*.6+rnd(-.9,.9);if(v[2]<.7)v[2]=v[0]=v[1]=0}}}for(const p of S.def)if(!cele(p))go(p,p.x,p.y,0,dt,8);
  // whoever made the tackle goes to the ground with him, not past him
  {const e=S.res,t=e&&e.p,o=e&&(e.type=='tackle'?S.run:e.type=='sack'?S.qb:null);if(t&&o&&t!=o&&t.team!=o.team){if(!e.at){const x=t.x-o.x,y=t.y-o.y,l=hyp(x,y)||1;e.at=1;S.tko=[x/l*.72,y/l*.72]}const k=1-Math.exp(-9*dt);t.x+=(o.x+S.tko[0]-t.x)*k;t.y+=(o.y+S.tko[1]-t.y)*k;t.vx=o.vx;t.vy=o.vy}}
 if(R&&(S.res.type=='td'||S.res.td)&&!G.pat&&S.dt>.2){const M=S.res.type=='td'?S.off:S.def;let n=0;for(const p of M){if(p==R||p.fall>0||p.gone)continue;const a=n++*1.1-2.4,rr=2.1+(n%3)*.55,x=clamp(R.x+Math.sin(a)*rr,-HX,HX),y=R.y-(S.res.type=='td'?1:-1)*Math.cos(a)*rr*.85;if(hyp(p.x-R.x,p.y-R.y)<34)go(p,x,y,9.4,dt,20)}}
  if(R&&S.res.slide){const v=hyp(R.vx,R.vy),n=Math.max(0,v-(S.dt<.16?2:7.4)*dt);if(v>0){R.vx*=n/v;R.vy*=n/v}R.x=clamp(R.x+R.vx*dt,-HX-1,HX+1);R.y+=R.vy*dt}else if(R)go(R,R.x,R.y+(S.res.type=='td'?6:S.res.td?-6:0),(S.res.type=='td'||S.res.td)&&S.dt<.75?5:0,dt,10);for(const o of[...S.dl,...S.ol])o.push=0;
  if(b&&!b.dv&&S.res.type=='inc'){b.z=Math.max(.12,b.z-dt*7);b.y+=dt*1.5}}
 apart(R,q)}
function apart(R,q){if(S.gold)goldRoom(); // keep bodies from passing through each other
 const A=S.all;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],c=A[j],dx=c.x-a.x,dy=c.y-a.y,d=hyp(dx,dy),m=.72;if(d<m&&d>1e-4&&!a.fall&&!c.fall){const k=(m-d)/d*.5,fa=a==R||a==q?.15:1,fc=c==R||c==q?.15:1;a.x-=dx*k*fa;a.y-=dy*k*fa;c.x+=dx*k*fc;c.y+=dy*k*fc}}
}
// every blocker takes his own man, starting with whoever threatens the runner most
function assign(R){if((S.as=(S.as||0)-1)>0)return;S.as=8;const B=[...S.wr.filter(w=>w!=R&&w.role!='rb'),S.ol[2]];for(const b of B)b.bt=null;const T=S.db.filter(d=>!d.fall&&!(d.stun>.3)&&d.y>R.y-1.5&&!d.wr).map(d=>[d,hyp(d.x-R.x,d.y-R.y)+(visL&&visL.R==R&&!G.poss?Math.min(4,nearOn(visL.w,d.x,d.y).d)*1.3:0)]).sort((a,b)=>a[1]-b[1]).map(q=>q[0]);for(const d of T){let n=null,m=13;for(const b of B){if(b.bt||b.push&&b==S.ol[2])continue;const c=hyp(d.x-b.x,d.y-b.y)-(b.last==d?2:0);if(c<m){m=c;n=b}}if(n){n.bt=d;n.last=d}}}
function carry(dt){
 const R=S.run,L=G.los,u=S.u;if(S.stiff&&(S.stiff.t-=dt)<0)S.stiff=null;S.grace-=dt;S.safe-=dt;S.burst-=dt;S.wob-=dt;S.mcd-=dt;S.fat=Math.max(0,(S.fat||0)-dt*.62);if(G.poss==1||crAuto())aiRun(dt);
 let sp=R.spd*(G.poss?lerp(.915,.87,S.oe):S.rb?.89:.86);const vh=laneHelp(R),ol=onLane();if(ol)sp*=1.06;if(ab(R,'home')&&R.y>G.los+7){sp*=1.055;if(!S.hm_){S.hm_=1;abS(R)}}
 if(S.burst>0&&!S.wrap){const ft=S.ft||0;if(S.dir){const cu=1-Math.exp(-dt*24),tv=S.dir*(S.spin?6.2-ft*1.1:12-ft*1.85)*(ab(R,'cutter')?1.13:1)*(S.wz==3?.84:S.wz==2?.94:1),ty_=Math.max(Math.min(R.vy,sp*((S.spin?.70:.90)-ft*.08)),sp*.55);R.vx+=(tv-R.vx)*cu;R.vy+=(ty_-R.vy)*cu;R.x+=R.vx*dt;R.y+=R.vy*dt}else go(R,R.x+S.steer*2,R.y+9,sp*(1.02-ft*.06),dt,40)}
 else if((S.bk=backIn())>0){/* giving ground: the quarterback as far as he likes, anyone else ten yards behind the line (five on a return) */const m=backMin(R);go(R,R.x+S.steer*9,Math.max(m-.4,R.y-9*S.bk),sp*(.55+.33*Math.max(S.bk,Math.abs(S.steer))),dt,26);if(R.y<m){R.y=m;R.vy=Math.max(0,R.vy)}if(R.y<-9.5)return end('tackle',Math.min(0,R.y),{p:null})}
 else{const edge=R.x>HX-2?-.35:R.x<-HX+2?.35:0,lane=S.rb&&R.y<L+.5?clamp(((S.play.run!==undefined?S.play.run:S.play.qx?S.play.qx*1.4:R.x)-R.x)/4,-1,1):0,sx=vh!==null&&(Math.abs(S.steer)<.1||Math.abs(S.steer-vh)<.8)?Math.abs(S.steer)<.1?vh||.001:lerp(S.steer,vh,.45):(Math.abs(S.steer)>.1&&(G.poss==0||!lane)?S.steer:0)||(R.y<L-1.2?lane:0)||(S.ko&&S.lane&&R.y<S.ky+13?clamp((laneX()-R.x)/5,-.8,.8):0)||vision(R)||edge;go(R,R.x+sx*9,R.y+9*(1-(lane&&Math.abs(S.play.run)>5?.75:.35)*Math.abs(sx)),sp,dt,26)}
 if(R.y>=100)return end('td',100);if(Math.abs(R.x)>HX)return end('oob',R.y);
 for(const d of S.def){if(d.fall>0||d.wr)continue;if(d.stun>0){if(d.role=='dl')go(d,d.x,d.y,0,dt,15);continue}
  const r=hyp(R.x-d.x,R.y-d.y),held=(S.rb||S.gut)&&engaged(d),t=Math.min(1.3,r/d.spd*.75);let v=d.spd*(G.poss?1+S.oe*.07:1)*(ol?.98:1),reach=held?(G.poss?lerp(.70,.62,S.oe):lerp(.58,.74,S.de))*(ol?.70:1):ol?1.2:1.3;
  for(const w of S.ko?S.off:[...S.wr,S.ol[2]])if(w!=R&&w.blk==d&&hyp(w.x-d.x,w.y-d.y)<1.35){v*=ol?.18:.3;w.push=1;if(d!=u)reach=ol?.58:.82}
  if(d.dive>0){d.dive-=dt;{const e=1-Math.exp(-dt*20);d.vx+=(d.dx*13-d.vx)*e;d.vy+=(d.dy*13-d.vy)*e}d.x+=d.vx*dt;d.y+=d.vy*dt;reach=1.65;if(d.dive<=0){d.dive=0;d.fall=1.15;d.stun=1.2;d.vx*=.62;d.vy*=.62;emit('skid',{x:d.x,y:d.y});continue}}
  else if(held);
  else if(S.rb&&d!=u&&d.role!='dl'&&S.t<(d.rd=d.rd||(d.role=='lb'?rnd(.75,1.0):rnd(1.05,1.4))*(ab(d,'reader')?.5:1)*(1-.5*Math.min(1,S.kn||0))*(S.gr>0?.62:S.gr<0?1.25:1)*(G.poss?.92:lerp(1.08,.86,S.de))))go(d,d.x+(R.x-d.x)*.12,d.y-.25,d.role=='lb'?3.2:2.2,dt,12);
  else if(d==u&&S.joy)go(d,d.x+S.joy.x*6,d.y+S.joy.y*6,v*(S.tk>0?1.24:1.09),dt,30);
  else go(d,R.x+R.vx*t,R.y+R.vy*t+.4,v*1.035,dt,G.poss?24:21);
  if(r<reach&&S.grace<0){if(S.safe>0&&beat(d,S.dir)){if(S.dir){if(d!=u&&d.role!='dl'&&hyp(d.vx,d.vy)>4.5&&Math.random()<.38){/* he had already left his feet */const l=hyp(d.vx,d.vy);d.vx*=6.6/l;d.vy*=6.6/l;d.fall=.95;d.stun=1;d.lay=1;emit('skid',{x:d.x,y:d.y})}else d.stun=.62}else{d.stun=1.3;d.fall=1.2;d.lay=0;d.vx=R.vx*.62+(d.x-R.x)*2.2;d.vy=R.vy*.62;const q=S.hurd?.95:clamp(.86-((HEFT[d.role]||1)-.9)*.4,.6,.9);R.vx*=q;R.vy*=q;S.wob=.25;emit('hit',{x:d.x,y:d.y})}}else{if(S.safe>0)S.safe=0;const rx=d.vx-R.vx,ry=d.vy-R.vy,close=Math.max(0,(rx*(R.x-d.x)+ry*(R.y-d.y))/(r||1)),lunge=d==u&&d.dive>0;
   if(lunge&&(close>9||S.tk>0)){S.big=1;G.st.hit=(G.st.hit||0)+1;emit('big',{x:R.x,y:R.y});if(Math.random()<(S.tk>0?.75:.18+clamp((close-9)/9,0,1)*.3)){d.dive=0;return fumble(R,d.dx,d.dy)}R.vx=d.vx=d.dx*6.5;R.vy=d.vy=d.dy*6.5;return end('tackle',R.y,{p:d,big:1,hx:rx,hy:ry})}
   if(contact(R,d,rx,ry,close,held,lunge))return}}}
 if(S.wrap)drag(R,dt)
}
const live2_=()=>S.ph!='dead'&&S.ph!='pre';
function backMin(R){return R==S.qb?-99:S.ko?(S.ky===undefined?0:S.ky)-5:G.los-10}
// a man on the ground slides, and grass stops him quickly
function skid(d,dt){const k=Math.exp(-dt*4.2);d.vx*=k;d.vy*=k;d.x+=d.vx*dt;d.y+=d.vy*dt}
function vision(R){S.vt=(S.vt||0)-1;if(S.vt>0)return S.vs||0;S.vt=9;let bv=-99,bs=0;for(const k of[-.75,-.4,0,.4,.75]){const x=R.x+k*4,y=R.y+4*(1-.4*Math.abs(k));let m=6;for(const d of S.def){if(d.fall>0||d.stun>0)continue;const e=engaged(d)&&S.rb?1.1:0;m=Math.min(m,hyp(d.x+d.vx*.3-x,d.y+d.vy*.3-y)+e,hyp(d.x-(R.x+x)/2,d.y-(R.y+y)/2)+e+.6)}const v=Math.min(m,4)-Math.abs(k)*.5-(Math.abs(x)>HX-1.2?4:0)+(k==S.vs?.25:0);if(v>bv){bv=v;bs=k}}return S.vs=bs}
// ---- tackling: weight, speed, angle and balance decide it, not first touch ----
const BAL=[.18,.27,-.10,.50,.32];
const HEFT={dl:1.22,lb:1.06,s:.88,cb:.78};
function power(R){const b=R.role=='rb'?1:R.role=='qb'?.42:R.i==3&&!S.ko?.72:.50;return b+(ab(R,'bull')?.26:0)+(G.poss?S.oe*.16:up('juke')*.05+up('legs')*.04+xp_('pow')*.08)+(S.tk>0&&!G.poss?.4:0)+(R.fire?.18:0)+(R==S.run&&onLane()?.12:0)}
function shake(R,d,hard){d.wr=0;d.push=0;d.mt=S.t+1.5;d.stun=hard?1.4:.8;d.fall=hard||Math.random()<.6?1.1:0;if(d.fall){const l=hyp(d.x-R.x,d.y-R.y)||1;d.lay=(d.x-R.x)*R.vx+(d.y-R.y)*R.vy<0?1:0;d.vx=R.vx*.45+(d.x-R.x)/l*2.4;d.vy=R.vy*.45+(d.y-R.y)/l*2.4}S.stiff={t:.45,d};emit('broke',{x:d.x,y:d.y})}
function contact(R,d,rx,ry,close,held,lunge){
 if(d.wr||S.t<(d.mt||0))return 0;const v=hyp(R.vx,R.vy),dx=d.x-R.x,dy=d.y-R.y,l=hyp(dx,dy)||1,face=v>1?(dx*R.vx+dy*R.vy)/l/v:0,m=HEFT[d.role]||1;
 let hit=(G.poss?0:S.X*KN.hit)+m*(.33+close*.038)*(face>.35?1.12:face<-.35?.80:.86);if(held)hit*=.52;if(lunge)hit+=.34+(S.tk>0?.3:0);if(G.poss)hit+=.07+S.oe*.05+(G.cs_&&G.cs_.hit||0)*.055;else hit+=.03;
 const k=hit-power(R)*(BAL[0]+BAL[1]*Math.min(1,v/R.spd))+(S.wob>0?.26:0)+(S.brk||0)*BAL[4]+rnd(-.26,.26);
 if(!S.wrap&&!lunge&&k<BAL[2]){S.brk=(S.brk||0)+1;shake(R,d);R.vx*=.80;R.vy*=.80;S.wob=.38;S.grace=.16;return 0}
 if(k>BAL[3]||S.wrap&&S.wrap.n>=2){R.vx=lerp(R.vx,d.vx,.5);R.vy=lerp(R.vy,d.vy,.5);end('tackle',R.y,{p:d,hx:rx,hy:ry});return 1}
 // wrapped up: he keeps his feet and drags for as long as his balance lasts
 d.wr=1;d.dive=0;d.ox=dx/l*.46;d.oy=dy/l*.46;const T=clamp(.50-k*.42+power(R)*.32,.22,1.15);
 if(S.wrap){S.wrap.n++;S.wrap.t=Math.min(S.wrap.t,.55)-.12;S.wrap.d=d}else{S.wrap={t:T,T,n:1,d,rx,ry,try:rnd(.35,.7)};emit('wrap',{x:R.x,y:R.y})}
 S.grace=.10;return 0}
function drag(R,dt){const w=S.wrap;w.t-=dt;const f=clamp(w.t/w.T,0,1),sp=R.spd*(.17+.38*f)*(w.n>1?.55:1)*(.72+power(R)*.32),v=hyp(R.vx,R.vy);if(v>sp){const k=1+(sp/v-1)*(1-Math.exp(-dt*15));R.vx*=k;R.vy*=k}
 for(const d of S.def)if(d.wr){d.push=1;const e=1-Math.exp(-16*dt);d.x+=R.vx*dt+(R.x+d.ox-d.x)*e;d.y+=R.vy*dt+(R.y+d.oy-d.y)*e;const g=1-Math.exp(-13*dt);d.vx+=(R.vx-d.vx)*g;d.vy+=(R.vy-d.vy)*g}
 // one honest chance to rip free while only one man has him
 if(w.try&&w.t<w.T*w.try){w.try=0;if(w.n==1&&Math.random()<clamp(power(R)*(G.poss?.24:.36)-.10*(HEFT[w.d.role]||1)-(w.d==S.u?.1+xp_('tk')*.05:0)-(S.brk||0)*.10,.01,.45))return free(R)}
 if(w.t<=0)end('tackle',Math.min(R.y+clamp(R.vy*.22,0,1.1),99.6),{p:w.d,hx:w.rx*.3,hy:Math.max(0,w.ry*.3),drag:1})}
function free(R,hard){for(const d of S.def)if(d.wr)shake(R,d,hard);S.wrap=null;S.brk=(S.brk||0)+1;S.grace=.30;S.wob=.25;R.vx*=1.15;R.vy=Math.max(R.vy,R.spd*.62)}
// ---- downs, scoring and the clock ----
const fgDist=()=>Math.round(100-G.los+17);
const GR=10.7,RUNUP=.6;
function kickLine(type){lineup(PLAY0,'stuff');const L=G.los,p=type=='punt',q=S.qb;S.ph='kick';S.rb=0;q.x=p?0:-2.2;q.y=L-(p?14:10.6);
 [[-5.2,-.9],[.45,-7.05],[5.2,-.9],[6.8,-1.2]].forEach(([x,y],i)=>{const w=S.wr[i];w.x=p&&i==1?-2.6:x;w.y=L+(p&&i==1?-6:y)});S.hold=p?null:S.wr[1];
 S.db.forEach((d,i)=>{d.x=[-6.4,6.6,-2.9,-.6,2.9,0][i];d.y=L+(i==5?(p?46:7):.95)});if(p)S.db[5].y=Math.min(104,L+46);
 S.u=G.poss?S.dl[1]:null;S.k={type,stage:'aim',t:0,hold:0,on:0,wind:G.wind||0,sw:rnd(6),pow:0,ang:0,drift:0}}
function kickV(k){const p=k.type=='punt',th=p?.98:.80,R=p?20+k.pow*37:24+k.pow*45,v=Math.sqrt(GR*R/Math.sin(2*th));return{h:v*Math.cos(th),z:v*Math.sin(th),R}}
function sway(k){return Math.sin(k.hold*2.7+k.sw)*(.012+k.pow*k.pow*.016+Math.max(0,k.hold-1.5)*.022+(k.pow>.96?.03:0))+Math.sin(k.hold*6.1+k.sw*2)*.004*(1+Math.max(0,k.hold-1.5)*2)}
function kickGo(){const k=S.k;if(!k||k.stage!='aim')return;k.dir=k.ang+sway(k);k.stage='run';k.t=0;emit('approach')}
function aiKick(type){const k=S.k,d=fgDist(),L=G.los;k.pow=type=='punt'?rnd(.62,.95):clamp((d+rnd(5,9)-24)/45,.1,1);const v=kickV(k),T=(110-L+7)/v.h/1,e=type=='punt'?rnd(-.16,.16):(rnd(-1,1)+rnd(-.5,.5))*(.020+.00125*d)*lerp(1.15,.75,S.oe);k.ang=e-(type=='punt'?0:.5*k.wind*.047*T*T/(117-L));k.sw=0;k.hold=0;k.dir=k.ang;k.stage='run';k.t=0;emit('approach')}
function kicking(dt){
 const k=S.k,q=S.qb,L=G.los,p=k.type=='punt';k.t+=dt;
 if(k.stage=='aim'){if(k.on&&!G.poss){k.hold+=dt;const c=clamp(k.hold/3.4,0,1);S.dl.forEach((d,i)=>{d.push=1;d.y=L+.9-c*c*4.2;S.ol[i<2?i:i+1].push=1;S.ol[i<2?i:i+1].y=d.y-1.02});
   if(k.hold>(p?4.2:3.5))return end('fg',0,{good:false,why:'Blocked',punt:p})}return}
 if(k.stage=='run'){const bx=p?0:-.32,by=p?L-11.6:L-7.35;const f=clamp(k.t/RUNUP,0,1);go(q,bx,by,6.2,dt,40);if(f<1)return;k.stage='fly';k.t=0;const v=kickV(k);k.vh=v.h;k.vz=v.z;k.x0=0;k.y0=p?L-11:L-7;k.z0=p?.9:.15;emit('kick');
  if((G.poss||live2())&&S.kb!==undefined&&Math.abs(S.kb-S.t)<(live2()?.2:.13)&&Math.random()<(S.tk>0?.9:.55)){S.kb=undefined;mo(.6);return end('fg',0,{good:false,why:'You blocked it',blk:1,punt:p})}}
 go(q,q.x,q.y+.4,1.2,dt,8);
 const t=k.t,x=k.x0+Math.sin(k.dir)*k.vh*t+.5*k.wind*.047*t*t,y=k.y0+Math.cos(k.dir)*k.vh*t,z=k.z0+k.vz*t-GR/2*t*t;S.ball=S.ball||{};Object.assign(S.ball,{x,y,z:Math.max(.12,z),spin:1});
 for(const d of S.dl)go(d,d.x,d.y,0,dt);
 if(p&&t>=.85&&!k.land){const f=(k.vz+Math.sqrt(Math.max(0,k.vz*k.vz-2*GR*(1.35-k.z0))))/GR,X=k.x0+Math.sin(k.dir)*k.vh*f+.5*k.wind*.047*f*f,Y=k.y0+Math.cos(k.dir)*k.vh*f;if(Math.abs(X)<HX-1&&Y<96&&f-t>.8&&!(k.no)){Object.assign(G,{kx:-X,ky:100-Y,kz:z,kT:f-t,ksx:-x,ksy:100-y,kl:100-L});return end('punt',Y,{live:1,why:'',far:Math.round(Y-L)})}k.no=1}
 if(!p){if(!k.done&&(y>=110||z<.1)){k.done=1;k.far=Math.abs(x);const ok=y>=110&&z>3.45,up_=Math.abs(k.far-3.1);k.good=ok&&k.far<3.1;if(ok&&up_<.17){k.good=Math.random()<.5;emit('doink',{good:k.good})}k.why=y<110?'Short':z<=3.45?'Under the bar':k.good?up_<.17?'Off the upright and in':'':up_<.17?'Off the upright':x<0?'Wide left':'Wide right';k.end=t+.45}
  if(k.done&&t>k.end)end('fg',0,{good:k.good,why:k.why,far:k.far})}
 else{const r=S.db[5];if(!k.land)go(r,x+(k.wind*.02),Math.min(y+2,L+58),7.4,dt);
  if(z<=.1&&t>.3&&!k.land){k.land=1;const out=Math.abs(x)>HX;let yy=Math.min(y,112),why='';if(yy>=100)why='Touchback';else if(out){why=yy>90?'Coffin corner':'Out of bounds'}else{yy+=rnd(0,4);const hang=t,ret=yy>91?0:Math.max(0,rnd(-2,9)+(3.6-hang)*5);if(yy>=100)why='Touchback';else{yy-=ret;why=yy>=90?'Pinned deep':ret>1?Math.round(ret)+' yard return':'No return'}}k.res={y:yy,why};k.end=t+.7}
  if(k.land&&t>k.end)end('punt',k.res.y,{why:k.res.why,far:Math.round(Math.min(100,k.res.y)-L)})}
}
// Kickoffs. The ball is already in the air when we join it; then it is a live return with real blocking.
// Returns. G.ko is 1 for a kickoff and 2 for a punt already in the air; the K values say where that punt is and where it comes down.
const KP=['rd','rw','last5','tend','kx','ky','kz','kT','ksx','ksy','kl'];
function koLine(){const pt=G.ko==2;G.ko=0;G.los=6;G.first=100;G.down=1;lineup(PLAY0,'c3');const mine=!G.poss,R=S.wr[0];S.ko=pt?2:1;S.ph='air';S.type='lob';S.qb.role='wr';S.lane=0;S.fair=0;
 const B=[...S.ol,S.qb,S.wr[3],S.wr[1],S.wr[2]],bx=[-13,-6.5,0,6.5,13,-4,4,-10,10],by=[31,29,28,29,31,18,18,22,22],V=pt?G.kl-6:65;
 const tx=pt?G.kx:rnd(-8,8),ty=pt?G.ky:rnd(-5,9),T=pt?Math.max(1.1,G.kT):3;
 S.def.forEach((d,i)=>{d.x=-16.6+i*3.7+rnd(-.5,.5);d.y=V+rnd(-1.5,1.5);if(pt){d.x*=.78;if(Math.abs(d.x)>12){d.x*=1.2;d.y-=6}}d.vy=-7;d.spd=d.role=='dl'?7.1:mine?7.65:7.95;d.rush=0;d.lane=d.x;d.back=0});
 {const N=S.def.filter(d=>d!=S.db[3]&&d.role!='dl'&&!d.gone).sort((a,b)=>Math.abs(a.x)-Math.abs(b.x)).slice(0,mine?1:2);N.forEach((d,i)=>{d.x=d.lane=mine?tx*.2:i?5.5:-5.5;d.y=V+(pt?5:8);d.vy=0;d.back=1})} // a last line of coverage hangs back

 B.forEach((p,i)=>{p.x=bx[i]+rnd(-.6,.6);p.y=pt?Math.max(ty+7,Math.min(V-3-rnd(0,4),ty+by[i])):by[i]+4+rnd(-1,1);p.vy=0});S.u=mine&&!live2()?null:S.db[3];
 R.x=tx*.5+rnd(-2,2);R.y=ty+(pt?1.5:-1.5);R.vy=0;const x0=pt?G.ksx:0,y0=pt?G.ksy:65,z0=pt?G.kz:.3;S.ball={x0,y0,z0,tx,ty,T,t:0,vz:(1.35-z0+5.35*T*T)/T,x:x0,y:y0,z:z0,type:'lob',w:R};if(G.nd)away()}
const laneX=()=>clamp((S.ball?S.ball.tx:S.kx||0)*.4+S.lane*10,-14,14);
function koStep(dt){const b=S.ball,R=S.wr[0],u=S.u,lx=laneX();
 if(S.ph=='air'){b.t+=dt;const k=Math.min(1,b.t/b.T);b.x=lerp(b.x0,b.tx,k);b.y=lerp(b.y0,b.ty,k);b.z=b.z0+b.vz*b.t-5.35*b.t*b.t;go(R,b.tx,b.ty,5.6,dt,20);
  for(const d of S.def)if(d==u&&S.joy)go(d,d.x+S.joy.x*6,d.y+S.joy.y*6,d.spd*1.1,dt,28);else go(d,lerp(d.lane,b.tx,.25),d.y-6,d.spd*(d.back?.55:b.t<.4&&S.ko==1?.7:.92),dt,20);
  for(const o of S.off)if(o!=R){if(S.ko==2)go(o,lerp(o.x,lx,.12),Math.max(b.ty+8,o.y-4),6.4,dt,18);else go(o,lerp(o.x,lx,S.lane?.10:.02),o.y-3,S.lane?3.4:2.6,dt,14)}
  if(k>=1){const near=S.def.reduce((m,d)=>Math.min(m,hyp(d.x-R.x,d.y-R.y)),99);if(G.poss&&!live2())S.fair=S.ko==1?b.ty<0&&Math.random()<.75:near<7.5&&Math.random()<.85;S.kx=b.tx;S.ky=b.ty;const q=b.jq||0;S.ball=null;G.los=clamp(Math.round(b.ty),1,95);
   if(S.fair){S.run=R;R.catch=.42;emit('catch',{keep:0});return end('tackle',S.ko==1||b.ty<=0?25:R.y,{p:null,fair:1,tb:b.ty<=0?1:0})}
   start(R,.6);S.grace=.5;S.moves=G.poss?2:3+up('juke');R.spd*=1.03;if(q>0){S.dir=0;S.burst=q==2?.75:.35;if(q==2)S.moves++}}return}
 const used=new Map();for(const o of S.off){if(o==R)continue;o.push=0;let t=null,m=16;for(const d of S.def){if(d.fall>0||(used.get(d)||0)>0&&d!=o.blk)continue;const h=hyp(d.x-o.x,d.y-o.y)+(d.y<R.y-1?9:0)-(d==o.blk?2.5:0)-(S.lane&&Math.abs(d.x-lx)<6?3:0);if(h<m){m=h;t=d}}o.blk=t;if(t){used.set(t,(used.get(t)||0)+1);go(o,lerp(t.x,R.x,.16),t.y-.75,o.role=='ol'?6.3:7.2,dt,22);if(hyp(t.x-o.x,t.y-o.y)<1.3){o.push=1;t.hold_=(t.hold_||0)+dt;if(t.hold_>(t.hm=t.hm||(G.poss?rnd(.35,.95):rnd(.7,2.2)*(S.lane?Math.abs(t.x-lx)<7?1.45:.7:1)))){o.stun=.6;o.blk=null}}}else go(o,o.x,R.y+6,6,dt)}
 carry(dt)}
// a short, bouncing kick you try to win back yourself
let OSR=.35,OSV=7.1;
function onside(){G.ko=0;G.los=6;G.first=100;G.down=1;lineup(PLAY0,'c3');const g=rnd()<.5?-1:1;S.ko=3;S.ph='loose';S.grace=0;S.off.forEach((p,i)=>{p.x=g*rnd(-3,12)+(i>5?-g*8:0);p.y=i>5?rnd(38,46):rnd(50,53.5);p.stun=rnd(.05,OSR);p.vx=p.vy=0;p.role=='ol'&&(p.spd=5.6)});S.def.forEach((d,i)=>{d.x=g*(-7+i*2.1);d.y=66+rnd(-.4,.4);d.vy=-6.5;d.spd=7.3;d.rush=0;d.beat=0});
 S.loose={x:g*1,y:65,z:.2,vx:g*rnd(2.2,3.6),vy:-rnd(OSV-1.1,OSV+1.1),vz:rnd(6.2,7.4),t:-.5};S.ball=null;pickNear(g*6,58)}
const kickoff=p=>{give(p,35);G.ko=1};
function give(p,los){G.poss=p;G.los=clamp(los,1,99);G.down=1;G.first=Math.min(100,G.los+10);G.fresh=1}
function after(){G.tu=0;S.paid=1;
 if(S.pen&&S.pen.acc)return enforce();
 const r=S.res,p=G.poss,L=G.los,lead=G.sc[p]-G.sc[1-p];let msg='';
 if(G.pat){if(r.type=='td')G.sc[p]+=2;else if(r.type=='fg'&&r.good)G.sc[p]+=1;G.pat=0;kickoff(1-p)}
 else if(r.type=='td'){if(!p){G.st.yd+=100-L;G.st.td++}G.sc[p]+=6;if(G.ot)return{over:1,msg:''};give(p,98);G.first=100;G.fresh=0;G.pat=1;return{msg:'',pat:1}}
 else if(S.ko&&(r.type=='tackle'||r.type=='oob'))give(p,r.y<=0?25:Math.max(1,r.y));
 else if(r.type=='punt'){give(1-p,r.y>=100?20:100-r.y);if(r.live)G.ko=2}
 else if(r.type=='fg'&&r.punt){give(1-p,clamp(100-L+9,5,99))}
 else if(r.type=='fg'){if(r.good){G.sc[p]+=3;kickoff(1-p)}else give(1-p,Math.max(20,100-L+7))}
 else if(r.type=='ret'){G.st.int+=S.how=='int'?1:0;if(r.td){G.sc[0]+=6;G.st.td++;if(G.ot)return{over:1,msg:''};give(0,98);G.first=100;G.fresh=0;G.pat=1;return{msg:'',pat:1}}else give(0,100-r.y)}
 else if(r.type=='int'){if(p)G.st.int++;give(1-p,r.y>=100?20:100-r.y)}
 else{if(r.type!='inc'){if(!p)G.st.yd+=r.y-L;if(p&&r.type=='sack')G.st.sack++;if(r.y<=0){G.sc[1-p]+=2;kickoff(1-p);msg='Safety'}else{G.los=r.y;if(r.type!='oob'&&!G.ot)G.clock=Math.max(0,G.clock-(S.hq||toUse(p,lead)?4:lead>0?20:lead<0?8:12))}}
  if(!msg){if(G.los>=G.first){G.down=1;G.first=Math.min(100,G.los+10);G.fd=1}else{G.down++;if(G.down>4){msg='Turnover on downs';give(1-p,100-G.los)}}}}
 const tie=G.sc[0]==G.sc[1];if(G.ot&&!tie||G.clock<=0&&!tie)return{over:1,msg};if(G.clock<=0&&!G.ot){G.ot=1;return{msg:'Overtime. Next score wins'}}return{msg};
}
// ---- timeouts: three each. Yours is a button late in the game; the other team spends theirs when you try to run out the clock ----
const toMode=()=>!G.ot&&(!!MP||/^(run|fr|vd|mo|ex)$/.test(MODE))||arOn('drill'),toLeft=t=>(G.tmo||(G.tmo=[3,3]))[t];
function toUse(p,lead){if(!toMode())return 0;if(S.to){G.tmo[0]--;const n=G.tmo[0];G.tn=['Timeout',n?n+' left':'That was your last one'];G.tu=1;return 1}
 if(S.to2&&toLeft(1)>0){const n=--G.tmo[1];G.tn=[MP.n+' calls timeout',n?n+' left':'That was their last one'];G.tu=2;return 1}
 if(!MP&&!p&&lead>0&&lead<=16&&G.clock<100&&toLeft(1)&&MODE!='ar'&&!crOn()){G.tmo[1]--;const n=G.tmo[1];G.tn=[foe()[0]+' call timeout',n?n+' left':'That was their last one'];return 1}return 0}
const PLAY0=PLAYS.find(p=>p.n=='Smash');
function aiCall(){if(G.pat&&G.poss)return G.sc[1]-G.sc[0]==-2||G.sc[1]-G.sc[0]==-5&&G.clock<90?PLAYS[[10,12,17,0][rnd(4)|0]]:'fg'; // the computer picks its play, or its defense
 const go_=G.first-G.los,late=G.clock<75,behind=G.sc[1]<G.sc[0];
 if(G.poss==1){if(G.down==4){const d=fgDist(),need=late&&G.sc[0]-G.sc[1]>3;if(d<=52&&!need)return'fg';if(!(go_<=2&&G.los>42)&&!(late&&behind)){if(!live2()&&!easy()&&!G.fku&&G.los>30&&G.los<65&&go_<9&&Math.random()<.07)return FAKE.punt[rnd(2)|0];return'punt'}}
  const k=late&&behind?.08:go_<=3?.55:go_>=9&&G.down>2?.12:.38,t=Math.random()<k?'Run':go_>12||late&&behind&&Math.random()<.4?'Deep':['Short','Medium','Short','Medium','Deep'][rnd(5)|0],o=PLAYS.filter(p=>p.k==t);if(!live2()&&!easy()&&!(typeof crOn=='function'&&crOn())&&G.los>15&&Math.random()<.05){const o=TRK.filter(p=>!p.opt&&!p.lad);return o[rnd(o.length)|0]}if(!live2()&&!easy()&&!(typeof crOn=='function'&&crOn())&&Math.random()<.09)return RPO[rnd(3)|0];return o[rnd(o.length)|0]}
 if(G.book&&!G.poss){let F='',m=.95;for(const k in G.book.f)if(G.book.f[k]>m){m=G.book.f[k];F=k}if(F&&Math.random()<.25+(m-.95)*.5)return/^Run/.test(F)?'stuff':F=='Deep'?(Math.random()<.5?'c2':'c3'):F=='Short'?'press':'man'}
 const r=Math.random(),h=S.de||0,T=G.tend||{},sum=(T.Run||0)+(T.Short||0)+(T.Medium||0)+(T.Deep||0);if(sum>2.2&&Math.random()<.30+h*.35){const run=(T.Run||0)/sum,sh=(T.Short||0)/sum,dp=(T.Deep||0)/sum;if(run>.5)return Math.random()<.65?'stuff':'blitz';if(dp>.42)return Math.random()<.6?'c2':'c3';if(sh>.45)return Math.random()<.6?'press':'man'}return go_<=2&&r<.4?'stuff':r<.12+h*.16?'blitz':r<.4?'c3':r<.6?'c2':r<.88-h*.1?'man':'press'}
