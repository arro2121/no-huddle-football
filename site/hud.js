// The light rings on the grass and the gauges on the glass: one look for every meter, segmented, glowing, red to gold to green to ice
const HGL=`uniform vec3 c;uniform float a,f,n,t,rm,hot,lo;varying vec2 q;
vec3 ramp(float v){vec3 A=vec3(1.5,.18,.10),B=vec3(1.7,1.05,.08),C=vec3(.12,1.7,.45),D=vec3(.45,1.7,2.3);return v<1.?mix(A,B,v):v<2.?mix(B,C,v-1.):mix(C,D,v-2.);}
float bd(float r,float x,float y){float w=max(fwidth(r),.012);return smoothstep(x-w,x+w,r)*smoothstep(y+w,y-w,r);}
void main(){float r=length(q);if(r>1.3)discard;float an=fract(atan(q.x,q.y+1e-4)/6.28319+1.),w=clamp(fwidth(r)*n*.16,.02,.3),s=fract(an*n),g=smoothstep(.06,.06+w,s)*smoothstep(.94,.94-w,s),on=step(an,f);
vec3 k=mix(c*1.5,ramp(clamp(f,0.,1.)*3.),rm);float m=bd(r,.76,.98)*g,pu=.88+.12*sin(t*6.-r*9.);
vec3 col=mix(vec3(.012,.018,.03),k*pu*(1.+hot),on);float al=m*mix(lo,.97,on);
float e=exp(-abs(an-f)*40.)*step(.02,f)*step(f,.985)*bd(r,.72,1.03);col+=k*e*1.5;al=max(al,e*.9);
float sw=bd(r,.63,.675)*step(.55,fract(an*3.-t*(.22+hot*.5)));col=mix(col,k,sw*(1.-al));al=max(al,sw*.7);
float ot=bd(r,1.05,1.085)*step(.80,fract(an*4.+t*.12));col=mix(col,k,ot*(1.-al));al=max(al,ot*.6);
float gl=smoothstep(1.3,.95,r)*smoothstep(.55,.95,r)*(.10+.22*hot);col=mix(col,k,gl*(1.-al)*3.);al=max(al,gl);
gl_FragColor=vec4(col,al*a);}`;
function hrMat(o={}){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,extensions:{derivatives:true},uniforms:{c:{value:new THREE.Color(o.c||'#ffd21a')},a:{value:1},f:{value:1},n:{value:o.n||24},t:{value:0},rm:{value:o.rm||0},hot:{value:0},lo:{value:.5}},vertexShader:'varying vec2 q;void main(){q=(uv*2.-1.)*1.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:HGL});m.color=m.uniforms.c.value;return m}
const hrGeo=(r,flat)=>{const g=new THREE.PlaneGeometry(2.6*r,2.6*r);return flat?g.rotateX(-PI/2):g};
let HR=null;const HRL=[];
function hrInit(){const on=(m,r,o,fl=1)=>{m.geometry=hrGeo(r,fl);m.material=hrMat(o);HRL.push(m);return m};
 on(ring,1.02,{n:30});on(userR,.98,{n:24});on(jumpR,1.02,{n:30});on(looseR,.86,{n:20});on(aimR,.98,{n:24},0);lock.forEach(m=>on(m,.92,{n:20,rm:1}));
 const pk=new THREE.Mesh();on(pk,1.12,{n:30,rm:1});pk.renderOrder=3;pk.frustumCulled=false;pk.visible=false;scene.add(pk);HR={pk,sp:[2,2,2,2],pv:1,uf:0}}
// how much room a runner or a receiver has, from the nearest man who can still reach him
function hrRoom(w,L){let m=9;for(const d of L)if(d!=w&&!(d.fall>0)&&!d.rush){const r=hyp(d.x+(d.vx||0)*.18-w.x-(w.vx||0)*.18,d.y+(d.vy||0)*.18-w.y-(w.vy||0)*.18);if(r<m)m=r}return m}
const hrLv=m=>m<1.4?m/1.4*.95:m<2.3?.95+(m-1.4)/.9*.95:m<4.4?1.9+(m-2.3)/2.1*1.1:3;
const HLV=['Covered','Open','Wide open','Burned'];
function hudDraw(dt){if(!HR){if(!ring||!userR||!lock)return;hrInit()}
 const T=now%100,D=G.poss?-1:1,live=!home&&!RP.on;for(const m of HRL)if(m.visible)m.material.uniforms.t.value=T;
 const e_=1-Math.exp(-7*dt);
 // your receivers: the ring fills as he shakes his man
 for(let i=0;i<4;i++){const w=S.wr[i],m=lock[i];if(!w)continue;const u=m.material.uniforms;if(D<0){u.rm.value=0;u.f.value=1;u.hot.value=.4;m.material.color.setRGB(1.5,.12,.16);continue}
  const run=S.ph=='run'&&w==S.run,v=hrLv(hrRoom(w,run?S.def:S.db)*(run?.8:1));HR.sp[i]+=(v-HR.sp[i])*(S.ph=='pass'&&S.t<.4?1:e_);u.rm.value=1;u.f.value=clamp(HR.sp[i]/3,.05,1);const t=S.aim&&S.aim.w==w;u.hot.value=t?.7:HR.sp[i]>2.9?.4:0;u.a.value=S.ph=='pass'&&!t?.82:1;u.lo.value=t?.6:.42}
 // the landing ring: tighter aim fills it, a perfect lock lights it up
 if(ring.visible){const u=ring.material.uniforms,a=S.aim;if(a){u.f.value=S.lock?1:S.lk>.02?Math.min(1,S.lk):clamp(1.12-(a.err-.5)/3.2,.12,1);u.hot.value=S.lock?1.2:0;u.n.value=30}else if(S.ph=='air'&&S.ball){u.f.value=clamp(S.ball.t/S.ball.T,0,1);u.hot.value=.3}else{u.f.value=1;u.hot.value=0}}
 if(aimR.visible){const k=S.k;aimR.material.uniforms.f.value=k?clamp(k.pow,.04,1):1}
 // your defender: how close he is to making the play
 if(userR.visible){let v=1;const u=S.u,b=S.run||(S.ph=='air'&&S.ball?{x:S.ball.tx,y:S.ball.ty}:S.tgt_||(S.ph=='pass'?S.qb:null));if(D<0&&u&&b&&S.ph!='pre'){const d=hyp(b.x-u.x,b.y-u.y);v=clamp(1.04-(d-1.3)/16,.06,1)}HR.uf+=(v-HR.uf)*(1-Math.exp(-9*dt));const U=userR.material.uniforms;U.f.value=HR.uf;U.hot.value=HR.uf>.97&&S.ph!='pre'?.9:0}
 if(jumpR.visible)jumpR.material.uniforms.hot.value=.3;
 // the pocket: full and cool when he is clean, short and red when somebody is about to land
 {const p=HR.pk,on=live&&D>0&&S.ph=='pass'&&!wrOn()&&!S.scr&&!S.play.qbd&&S.t>.5;p.visible=on;if(on){const v=clamp((pressure()-.9)/4.2,0,1);HR.pv+=(v-HR.pv)*(1-Math.exp(-8*dt));const u=p.material.uniforms;u.f.value=Math.max(.05,HR.pv);u.hot.value=HR.pv<.3?.5+.5*Math.sin(now*16):0;u.a.value=.9;p.position.set(S.qb.x,.034,-S.qb.y)}else HR.pv=1}
 hudGlass(dt,live);bookCards();if(live){const s=liveSc(),k=s.join();if(k!=scK){const o=scK.split(',');scK=k;paintBoard();document.querySelectorAll('#bug em').forEach((e,i)=>{e.textContent=s[i];if(o.length>1&&+o[i]<s[i]){e.className='';void e.offsetWidth;e.className='zup'}})}}wzChip();abTags();if(live&&S.ph=='dead'&&!S.clp&&S.dt>(S.res&&S.res.type=='td'?1.9:.7))clipKeep();if(S.ph=='pre'&&!home&&$('sheet').hidden)dyPre();else if(!$('sbt').hidden)$('sbt').hidden=true}
// the glass: words over the man you are throwing to, and the buttons' own gauges
// what the other sideline has written down about each play you are holding
let bcK='';function bookCards(){const on=!home&&!G.poss&&S.ph=='pre'&&!$('pre').hidden&&G.book&&!$('plays').hidden&&Array.isArray(deck),B=[...$('plays').children];if(!on||!B.length||B.length!=deck.length){bcK='';return}const H=deck.map(P=>P&&P.n&&P.k!==undefined?Math.round(clamp(bkHeat(P),0,1)*5):0),k=H.join()+deck.map(p=>p&&p.n).join();if(k==bcK&&(!H.some(h=>h)||$('plays').querySelector('.bh')))return;bcK=k;B.forEach((b,i)=>{let e=b.querySelector('.bh');if(!H[i]){if(e)e.remove();return}if(!e){e=document.createElement('i');e.className='bh';b.append(e)}e.style.setProperty('--h',H[i]*20+'%');e.style.setProperty('--hc',H[i]>3?'#ff6a55':'#ffd21a');const s=b.querySelector('small');if(s&&H[i]>2)s.textContent=H[i]>3?'They know this one':'They have seen this'})}
let scK='',hgT=-1,hgV=-1;
function hudGlass(dt,live){const e=$('rl'),a=S.aim,w=a&&a.w,i=w?S.wr.indexOf(w):-1,on=live&&!G.poss&&S.ph=='pass'&&i>=0&&!wrOn()&&!(S.lock||S.lk>.02);if(e.hidden==on)e.hidden=!on;
 if(on){const v=gtV().set(w.x,2.75,-w.y).project(cam),l=HR.sp[i]>=2.9?3:HR.sp[i]|0;e.style.transform=`translate(${clamp((v.x*.5+.5)*innerWidth,62,innerWidth-62)}px,${clamp((.5-v.y*.5)*innerHeight,150,innerHeight-200)}px)`;if(l!=hgT){hgT=l;e.firstChild.textContent=HLV[l];e.className='l'+l}}else hgT=-1;
 const A=$('act');if(!A.hidden&&live){let v=1;if(wrOn())v=S.ph=='air'&&S.ball?clamp(1-(S.ball.T-S.ball.t-GTAP)/1.1,0,1):S.ph=='pass'?1-clamp((S.bcd||0)/3,0,1):1;else if(G.poss)v=S.ph=='pre'?1:HR.uf;v=Math.round(v*24)/24;if(v!=hgV){hgV=v;A.style.setProperty('--v',v*100+'%');A.style.setProperty('--gc',v>=.96?'#7fe9ff':v>.62?'#3dff8a':v>.3?'#ffd21a':'#ff6a55')}}
 const J=$('joy');if(!J.hidden){const j=S.joy||(S.sv&&S.scr?S.sv:null);J.style.setProperty('--on',j?1:0);if(j)J.style.setProperty('--an',Math.atan2(j.x,j.y)+'rad')}}
