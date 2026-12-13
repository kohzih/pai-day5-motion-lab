const $ = s => document.querySelector(s), all = s => document.querySelectorAll(s);
const ink='#111d33', blue='#0069c0',red='#d44414', green='#007f78',gold='#ffda30';
const colors=[blue,red,green];
const {sin,cos,PI,sqrt,exp,abs,min,max,log10,atan}=Math;
const fmt=(x,d=2)=>Number(x.toFixed(d)).toFixed(d);
const pad=i=>String(i).padStart(2,'0');
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const state=[{mode:0,x:12},{mode:0},{mode:1,z:.5,tau:1},{mode:0,k:1},{mode:0,p:2,d:.2,i:1},{mode:0,anti:0},{mode:0,k:100},{mode:0,set:0},{mode:0}];
let page,v,t=0,T=4,playing=false,last=0,rate=1,draw,frame=0;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const stage=$('#display'),buttons=$('#controls'),play=$('#play'),seek=$('#seek');
const svg=(body,h=216)=>`<svg viewBox="0 0 600 ${h}" role="img" aria-label="${stories[page].lab}" fill="${ink}">${body}</svg>`;
const line=(x,y,a,b,color=ink,width=2,dash='')=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
const dot=(x,y,r,c=blue)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${ink}" stroke-width="2"/>`;
const txt=(x,y,s,c=ink,size=19,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}">${s}</text>`;
const box=(x,y,w,h,c,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${ink}" stroke-width="3"/>`;
const group=(x,y,b)=>`<g transform="translate(${x} ${y})">${b}</g>`;
const path=(s,c,w=3)=>`<path d="${s}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const legend=names=>'<div class="legend">'+names.map((s,i)=>`<span><i style="background:${colors[i]}"></i>${s}</span>`).join('')+'</div>';
const now=s=>{if($('#result').textContent!==s)$('#result').textContent=s};
function choice(key,names,values=names.map((_,i)=>i)){
 const el=document.createElement('div');el.className='choice';
 names.forEach((s,i)=>{
 const b=document.createElement('button');b.textContent=s;b.setAttribute('aria-pressed',v[key]===values[i]);
 b.onclick=()=>{
 const index=Array.from(buttons.querySelectorAll('button')).indexOf(b);
 const keepTime=page===1&&v.mode<3&&i<3&&!playing||page===5&&v.mode<2&&i<2&&!playing||page===7&&!playing;
 const saved=t;v[key]=values[i];if(page===6)v.k=v.mode?200:100;
 setup(true);if(keepTime){t=saved;run(false)}
 buttons.querySelectorAll('button')[index]?.focus({preventScroll:true})};el.append(b)
 });buttons.append(el)
}
function slider(key,name,lo,hi,step,unit=''){
 const block=document.createElement('div');
 block.innerHTML=`<label for="range${key}">${name}<output></output></label><input type="range" id="range${key}" min="${lo}" max="${hi}" step="${step}" value="${v[key]}">`;
 const input=block.querySelector('input'),out=block.querySelector('output');
 function update(){out.textContent=(key==='x'&&v[key]>0?'+':'')+v[key]+unit}
 input.oninput=()=>{v[key]=+input.value;update();setup(false)};update();buttons.append(block)
}
function sync(){
 play.innerHTML=playing?'Ⅱ':'▶';play.setAttribute('aria-label',playing?'一時停止':'再生');seek.value=Math.round(t/T*1000);$('#time').textContent=fmt(t)+' s';draw(t)
}
function run(on){
 cancelAnimationFrame(frame);playing=on;last=performance.now();sync();if(on)frame=requestAnimationFrame(step)
}
function step(stamp){
 t=min(T,t+min(.08,max(0,(stamp-last)/1000))*rate);last=stamp;if(t>=T)playing=false;sync();if(playing)frame=requestAnimationFrame(step)
}
play.onclick=()=>{if(t>=T)t=0;run(!playing)};
seek.oninput=()=>{t=T*seek.value/1000;run(false)};
$('#reset').onclick=()=>{t=0;run(true)};
function setup(reset=true){
 if(reset)buttons.replaceChildren();
 const options=(...a)=>reset&&choice(...a),range=(...a)=>reset&&slider(...a);
 const mode=v.mode;let hint='';T=4;rate=1;
 switch(page){
 case 0:{
 options('mode',['開ループ','閉ループ']);range('x','箱の位置',-15,15,1,' cm');
 hint='まず箱を動かしてから「閉ループ」に切り替えよう。手が向かう先はどう変わるかな？';
 T=3.5;draw=arm;break
 }
 case 1:{
 options('mode',['位置','速度','トルク','接続']);
 if(mode===3){
 T=12;rate=2;
 chart(['直列','並列','負帰還'],[x=>2*(1-exp(-x/2))**2,x=>3-exp(-x)-2*exp(-x/2),x=>2/3*second(x,sqrt(1.5),.75/sqrt(1.5))],0,3.2,'出力');
 hint='入力を 1 にすると、直列は 2、並列は 3、直列に負帰還をかけると 2/3 に近づくよ。'
 }else{
 T=2;rate=.4;
 const target=[x=>.5*sin(PI*x),x=>.5*PI*cos(PI*x),()=>2][mode],err=[x=>-.1*sin(6*PI*x),x=>-.6*PI*cos(6*PI*x),x=>-.5*sin(2*PI*x)][mode];
 const a=[.65,3.6,2.7][mode];chart(['目標','実測','誤差'],[target,x=>target(x)-err(x),err],-a,a,['m','m/s','N·m'][mode]);
 hint='再生を止めて 0 秒で「位置」と「速度」を見比べよう。位置の誤差は 0 でも、速さには差があるよ。'
 }break
 }
 case 2:{
 options('mode',['1次系','2次系']);T=mode?10:5;rate=1.5;
 if(mode){range('z','減衰比 ζ',.1,2,.1);hint='ζ を 0.5、1、1.5 と変えてみよう。1 より小さいと、最初の山が目標より高くなるよ。'}
 else{range('tau','時定数 τ',.5,2,.5,' s');hint='時間を τ と同じ値に合わせると、どの設定も出力は約 0.63 だよ。'}
 chart(['出力','目標'],[mode?x=>second(x,2,v.z):x=>1-exp(-x/v.tau),()=>1],0,mode?1.8:1.15,'');break
 }
 case 3:{
 if(mode&&v.k<1)v.k=1;
 options('mode',['根軌跡','ボード線図']);range('k','ゲイン K',mode?1:0,20,.5);
 stability();hint=mode?'位相が −180° になる周波数で、青い線が 0 dB に届くのは K がいくつのとき？':'K を 18 の前後で動かそう。薄い赤の側に入った極は、時間とともに大きくなる成分だよ。';break
 }
 case 4:{
 options('mode',['P','PD','PID']);range('p','比例 Kp',.5,15,.5);if(mode===2)range('i','積分 Ki',.5,10,.5);if(mode)range('d','微分 Kd',.1,2,.1);
 T=10;rate=1.7;const d=mode?v.d:0,i=mode===2?v.i:0,p=v.p;
 let e=1/(1+d),sum=0;const data=seq(10000,()=>{let old=e;e+=(1-(1+p)*e-i*sum)*.001/(1+d);sum+=old*.001;return old});
 const err=x=>data[Math.round(x*1000)];
 chart(['出力','目標','誤差'],[x=>1-err(x),()=>1,err],min(-.2,...data)-.04,max(1.2,1-min(...data))+.04,'');
 hint=mode===2?'I があると、このモデルでは最終的にずれが消えるよ。Kp を 2 にして Ki を 10 まで上げると？':'この設定では、いくら待っても '+fmt(1/(1+p),3)+' のずれが残るよ。PID と比べよう。';break
 }
 case 5:{
 options('mode',['位置','速さ','速度 PI']);
 if(mode<2){
 const a=.6;T=1/.3+a;const pos=x=>x<a?.25*x*x:x>T-a?1-.25*(T-x)**2:.3*(x-a/2);
 chart(['PTP','CP'],[mode?x=>.5*min(x,T-x,a):pos,mode?()=>1/T:x=>x/T],0,mode?.35:1.1,mode?'m/s':'m');
 hint='PTP は最初と最後の 0.6 秒で速さを変えるよ。等速の CP と、途中の位置がどう違うか見てみよう。'
 }else{
 options('anti',['飽和時は積分停止','積分を続ける']);T=.25;rate=.05;
 let speed=0,I=0;const data=seq(250,()=>{let old=speed;const e=1-speed;let u=max(-5,min(5,10*e+200*(I+.001*e)));if(v.anti||abs(u)<5)I+=.001*e;speed+=.02*(u-speed);return old});
 chart(['速度','目標'],[x=>data[Math.round(x*1000)],()=>1],0,1.25,'m/s');
 hint='最初の 0.25 秒を拡大したよ。指令が上限の間に積分を続けると、目標を少し行きすぎるね。'
 }break
 }
 case 6:{
 options('mode',['力制御','位置 ＋ 力']);range('k','面の硬さ k',100,300,10,' N/m');
 T=2;rate=.45;draw=contact;hint=mode?'赤い印が横の目標。手は少し遅れて追いながら、縦の力を 10 N に保つよ。':'硬さを 100 から 200 に変えてみよう。10 N になるまでに、どれだけ沈むかな？';break
 }
 case 7:{
 options('mode',['インピーダンス','アドミッタンス']);options('set',mode?['重い','中間','軽い']:['硬い','中間','柔らかい']);
 T=2;rate=.45;const [m,b,k]=(mode?[[5,10,0],[1,2,0],[.2,.5,0]]:[[1,5,50],[1,3,20],[1,1,5]])[v.set];
 let x=0,s=0;const data=seq(2000,(_,j)=>{const val=[x,s];const a=((j>=200?5:0)-b*s-k*x)/m;x+=s*.001;s+=a*.001;return val});
 options('quantity',['変位','速度']);const q=v.quantity||0;
 const values=data.map(pair=>pair[q]);chart([q?'速度':'変位'],[x=>values[Math.round(x*1000)]],min(0,...values)*1.15,max(...values)*1.15,q?'m/s':'m');
 hint='M = '+m+'、B = '+b+'、K = '+k+'。'+(mode?'ばねがないので、押す間は速度が '+fmt(5/b)+' m/s に近づくよ。':'押し続けたときの最終変位は '+fmt(5/k)+' m。2秒で落ち着いたかな？');break
 }
 case 8:{
 options('mode',['①','②','③','④']);T=5;draw=pendulum;
 hint='③ と ④ は戻す強さが同じ。動きを抑える Kd だけを変えて、揺れの残り方を見比べよう。図は簡略モデルだよ。';break
 }
 }
 $('#tip').textContent=hint;
 if(reset)t=motion.matches?T:0;
 else if(page===0&&t>.55&&!motion.matches)t=.55;
 run(!(page===3&&!mode)&&(reset?!motion.matches:playing||(page===0&&!motion.matches)))
}
state[7].quantity=0;
function second(x,w,z){
 if(z===1)return 1-exp(-w*x)*(1+w*x);
 const a=sqrt(abs(1-z*z)),u=w*a*x;
 return 1-exp(-z*w*x)*(z<1?cos(u)+z/a*sin(u):Math.cosh(u)+z/a*Math.sinh(u))
}
function chart(names,fs,lo,hi,unit){
 const X=x=>75+490*x/T,Y=y=>178-152*(y-lo)/(hi-lo);
 let base=seq(4,u=>line(75,26+u*152,565,26+u*152,'#b0cad8',1)+txt(66,32+u*152,+fmt(hi-u*(hi-lo),2),ink,17,'end')+txt(75+490*u,203,+fmt(T*u,T<1?3:2),ink,17)).join('');
 base+=line(75,20,75,178)+line(75,Y(0),565,Y(0))+txt(582,203,'s')+txt(10,16,unit,ink,16,'start');
 fs.forEach((f,i)=>{base+=path('M'+seq(400,u=>fmt(X(u*T))+','+fmt(Y(f(u*T)))).join(' L'),colors[i],3.6)});
 stage.innerHTML=legend(names)+svg(base+'<g id="cursor"></g>',212);
 draw=x=>{const vals=fs.map(f=>f(x));$('#cursor').innerHTML=line(X(x),21,X(x),178,ink,1.8,'5 5')+vals.map((y,i)=>dot(X(x),Y(y),6,colors[i])).join('');
 now(vals.map((y,i)=>names[i]+' '+fmt(y)).join('　')+(unit?'  ['+unit+']':''))}
}


function link(x,y,a,b){
 return line(x,y,a,b,ink,32)+line(x,y,a,b,'#aec8db',25)+line(x,y-4,a,b,'white',17)+line(x,y,a,b,'#328dc1',4)
}
function hinge(x,y){return dot(x,y,20,'white')+dot(x,y,12,'#46cfe2')+dot(x,y,5,ink)}
function claw(x,y,gap){
 const side=`<path d="M 8 0 L ${gap+7} 15 V 40 H ${gap-3} V 20 L -4 5 Z" fill="#a3b6c9" stroke="${ink}" stroke-width="3"/>`;
 return group(x,y,side+'<g transform="scale(-1 1)">'+side+'</g>'+box(-23,-21,46,26,'white',7)+box(-13,-15,26,13,'#14bdd2',4))
}
function arm(s){
 const goal=v.x, actual=v.mode?goal+(-18-goal)*exp(-3.35*s):-18*(1-min(1,s/1.15))**2;
 const f=min(1,max(0,(s-1.65)*2)),g=min(1,max(0,(s-2.18)*3)),caught=abs(goal-actual)<.2;
 const lift=caught?min(1,max(0,(s-2.58)*2))*46:0;
 const a=318+actual*9,b=318+goal*9,y=73+f*54-lift;
 // Project the elbow of two 205-unit links onto the diagram.
 const dx=a-74,dy=y-13-143,L=Math.hypot(dx,dy);
 const h=min(.54*sqrt(205**2-L**2/4),(143+dy/2-31)*L/dx,(74+dx/2-32)*L/(-dy));
 const px=74+dx/2+dy*h/L,py=143+dy/2-dx*h/L;
 let body=box(29,174,542,10,'#b5cedb',3)+box(40,135,68,39,'#98b4ca',5)+box(27,159,94,15,'#fdfdfd')+
 link(74,143,px,py)+link(px,py,a,y-13)+hinge(74,143)+hinge(px,py)+hinge(a,y-13);
 for(let j=-20;j<=25;j+=5){const X=318+9*j;body+=line(X,184,X,191,ink,2)+txt(X,212,j,ink,17)}
 body+=txt(574,211,'cm',ink,16)+line(b,24,b,174,red,2,'6 5')+group(b,156-lift,box(-18,-18,36,36,'#ff8924',3)+line(-15,-13,14,-13,'#ffd677',5)+line(12,-9,12,15,'#e65e0c',4))+claw(a,y,33-g*11);
 body+=txt(b,19,'▼ 箱',red,18);
 if(s>2.52)body+=group(532,83,box(-47,-25,94,45,caught?gold:'white',18)+txt(0,4,caught?'成功！':'空振り',ink,20));
 stage.innerHTML=svg(body,220);
 now('手の位置　'+fmt(actual,1)+' cm　　ずれ　'+fmt(goal-actual,1)+' cm')
}
function contact(s){
 const k=v.k,force=10*(1-(1-.001*k*(v.mode?.1:.2))**(s*1000)),depth=force/k;
 const x=v.mode?.5*s-.25*(1-.998**(s*1000)):.5,a=74+450*x,y=122+depth*540;
 let body=box(34,122,532,76,'#fff3ac',6);
 body+=`<path d="M${a-60},119 Q${a-45},${y} ${a-28},${y} h56 Q${a+45},${y} ${a+60},119" fill="#f6fcff" stroke="${ink}" stroke-width="3"/>`;
 body+=box(a-14,12,28,y-18,'#adc4d8')+box(a-34,y-18,68,18,'#43d5ee')+line(a,35,a,y-35,ink,4)+txt(a,y-28,'▼');
 if(v.mode)body+=txt(74+225*s,24,'▼',red,24)+txt(295,223,'横の位置　'+fmt(x)+' m   ／   目標　'+fmt(.5*s)+' m');
 stage.innerHTML=svg(body,232);now('反力　'+fmt(force,1)+' N　　押し込み　'+fmt(100*depth,1)+' cm')
}
const gains=[[.5,.05],[.5,.1],[5,.1],[5,.5]];
function pendulum(s){
 let a=0;const parts=gains.map(([p,d],i)=>{
 const w=sqrt(p/.05),z=d/(.1*w),deg=25*(1-second(s,w,z)),r=deg*PI/180;
 if(v.mode===i)a=deg;
 return group(78+148*i,47,(v.mode===i?box(-69,-39,138,215,'#fff5b8',9):'')+
 txt(0,-14,['①','②','③','④'][i])+line(-37,0,37,0,ink,5)+line(0,0,0,124,'#8d9eaa',2,'6 5')+
 line(0,0,122*sin(r),122*cos(r),ink,5)+dot(0,0,6,'white')+dot(122*sin(r),122*cos(r),14,v.mode===i?'#ff972b':'#3ec9dd')+txt(0,163,p+' / '+d,ink,17))
 });stage.innerHTML=svg(parts.join(''),233);const [p,d]=gains[v.mode];now('Kp = '+p+'　 Kd = '+d+'\n角度　'+fmt(a,1)+'°')
}
// One pole is on the real interval (-∞, -2]. Deflate the cubic to get the conjugate pair.
function poles(k){
 let l=-5,r=-2;
 for(let i=0;i<50;i++){const mid=(l+r)/2;if((mid+1)**2*(mid+2)+k>0)r=mid;else l=mid}
 const x=-(4+r)/2,y=sqrt(max(0,-(2+k)/r-x*x));
 return [[r,0],[x,y],[x,-y]]
}
function stability(){
 const k=v.k;let body='';
 if(!v.mode){
 const X=x=>470+x*94,Y=y=>122-y*38;
 body='<rect x="470" y="18" width="105" height="207" fill="#ffe0d9"/>'+line(33,122,576,122)+line(470,12,470,230)+txt(540,145,'実部')+txt(433,22,'虚部');
 for(let j=-4;j<=0;j++)body+=txt(X(j),145,j,ink,16);
 for(const j of [-2,-1,1,2])body+=txt(455,Y(j)+5,j,ink,15);
 for(let i=0;i<3;i++){body+=path('M'+seq(200,u=>{const [x,y]=poles(u*20)[i];return X(x)+','+Y(y)}).join(' L'),'#2998d0',4)}
 for(const [x,y] of poles(k))body+=group(X(x),Y(y),line(-7,-7,7,7,red,5)+line(7,-7,-7,7,red,5));
 stage.innerHTML=svg(body,240);draw=()=>{};
 now((k===18?'安定の境界':k>18?'不安定　右側に極が2個':'安定　すべての極が左側')+'\nラウス表の第1列　1, 4, '+ +fmt((18-k)/4)+', '+(2+k))
 }else{
 const db=w=>20*log10(k/((1+w*w)*sqrt(4+w*w))),phase=w=>-(2*atan(w)+atan(w/2))*180/PI;
 const X=u=>88+476*u,U=w=>(log10(w)+1)/2,A=w=>65-db(w)*1.6,B=w=>147-phase(w)*.32;
 for(const w of [.1,1,10]){let x=X(U(w));body+=line(x,20,x,239,'#a8bbc6',1)+txt(x,259,w,ink,16)}
 for(const [y,label] of [[65,'0 dB'],[129,'−40'],[147,'0°'],[B(sqrt(5)),'−180°']])body+=line(85,y,565,y,ink,1.5,'5 3')+txt(78,y+5,label,ink,17,'end');
 for(const [f,c] of [[A,blue],[B,red]])body+=path('M'+seq(200,u=>X(u)+','+f(10**(2*u-1))).join(' L'),c,4);
 body+=txt(300,259,'角周波数',ink,15)+txt(463,259,'rad/s',ink,15);
 stage.innerHTML=svg(body+'<g id="cursor"></g>',270);
 draw=x=>{const u=x/T,w=10**(2*u-1),a=X(u);$('#cursor').innerHTML=line(a,14,a,238,ink,2)+dot(a,A(w),6)+dot(a,B(w),6,red);
 now('ω = '+fmt(w)+' rad/s　'+fmt(db(w),1)+' dB　'+fmt(phase(w),1)+'°\nゲイン余裕　'+fmt(20*log10(18/k),1)+' dB')}
 }
 $('.transport').style.display=v.mode?'flex':'none'
}
const chapters=[...stories,review];
$('#points').innerHTML=review.points.map((point,i)=>`<li>
 <b class="step-number">${pad(i+1)}</b>
 <div><h3>${point.title}</h3><p>${point.text}</p>
 ${point.extra?'<p>'+point.extra+'</p>':''}
 <div class="revisit"><small>講義スライド p.${point.pages}</small>
 ${point.lessons.map(n=>`<a href="#${n}" aria-label="第${n}話 ${stories[n-1].topic}の実験に戻る">第${n}話 ↗</a>`).join('')}
 </div></div></li>`).join('');
function go(){
 cancelAnimationFrame(frame);playing=false;
 page=Number(location.hash.slice(1))-1;if(!Number.isInteger(page)||!chapters[page])page=0;
 const s=chapters[page],final=s===review,beforeReview=page===stories.length-1;
 const label=final?'まとめ':'第'+(page+1)+'話';
 document.title=s.title+'｜'+label+' マンガで学ぶ運動制御';
 $('#title').textContent=s.title;$('#number').textContent=label;
 $('#progress').innerHTML='<strong>'+pad(page+1)+'</strong> / '+chapters.length;
 all('.prev').forEach(b=>b.disabled=!page);
 $('nav .next').innerHTML=final?'最初へ <span>↺</span>':(beforeReview?'まとめへ':'次の話')+' <span>→</span>';
 $('.bottom .next').textContent=final?'第1話に戻る ↺':beforeReview?'まとめへ →':'次へ　'+stories[page+1].topic+' →';
 $('#comic').innerHTML=s.say.map((line,i)=>{
  const panel=final?(i?stories.length-1:0):page;
  return `<figure><div class="pic" role="img" aria-label="${s.scene[i]}"><div class="art" style="--sheet:url(${i?'pico':'mio'}.webp);--pos:${panel%3*50}% ${Math.floor(panel/3)*50}%"></div></div><figcaption><b>${i?'ピコ':'ミオ'}</b><span>${line}</span></figcaption></figure>`
 }).join('');
 $('#review').hidden=!final;$('.lab').hidden=final;$('#note').hidden=final;
 if(!final)showExperiment(s);
 const q=s.q;$('#quiz').innerHTML='<strong>'+(final?'仕上げの応用クイズ':'ひとくちクイズ')+'</strong><p>'+q[0]+'</p>'+q.slice(1,-2).map(a=>'<button>'+a+'</button>').join('')+'<div role="status" id="feedback"></div>';
 all('#quiz button').forEach((b,i)=>b.onclick=()=>{all('#quiz button').forEach(el=>el.setAttribute('aria-pressed',b===el));$('#feedback').textContent=(i===q.at(-2)?'正解！　':'おしい！　')+q.at(-1)});
 $('#list').innerHTML=chapters.map((s,i)=>`<a href="#${i+1}" ${i===page?'aria-current="page"':''}><b>${pad(i+1)}</b><span>${s.title}<small>${s.topic}</small></span></a>`).join('');
 window.scrollTo(0,0)
}
function showExperiment(s){
 v=state[page];
 $('#experiment').textContent=s.lab;$('#ref').textContent='演習 '+s.ref;$('#note').open=false;
 $('#explain').innerHTML='<h3>'+s.topic+'</h3>'+s.note.map((p,i)=>'<p class="'+(i%2?'formula':'')+'">'+p+'</p>').join('');
 if(page===0){
 const diagram=svg(txt(45,35,'目標 r')+line(16,62,111,62)+txt(97,68,'▶')+dot(128,62,19,'white')+txt(128,68,'Σ')+txt(110,46,'+')+txt(107,96,'−')+
 line(147,62,230,62)+txt(189,45,'誤差 e')+txt(217,68,'▶')+box(230,36,96,52,'#ffe260')+txt(278,69,'制御器')+
 line(326,62,399,62)+txt(360,45,'指令 u')+txt(390,68,'▶')+box(399,36,110,52,'#a8e9ff')+txt(454,69,'モーター')+
 line(509,62,583,62)+txt(575,68,'▶')+txt(549,35,'位置 y')+dot(540,62,4,ink)+
 path('M540 62 V144 H128 V81',blue,3)+txt(128,99,'▲',blue)+box(270,120,127,48,'white')+txt(334,151,'センサー',blue)+txt(182,151,'◀',blue),180);
 $('#explain .formula').innerHTML=diagram.replace(s.lab,'目標から手の位置を引いた誤差が制御器に入り、センサーが位置を戻す負帰還の図')
 }
 $('.transport').style.display='flex';setup()
}
all('.prev').forEach(b=>b.onclick=()=>location.hash=page);
all('.next').forEach(b=>b.onclick=()=>location.hash=page===chapters.length-1?1:page+2);
const dlg=$('dialog');
$('#toc').onclick=()=>dlg.showModal();$('#close').onclick=()=>dlg.close();
$('#list').onclick=()=>dlg.close();
window.addEventListener('keydown',e=>{
 if(dlg.open||e.target.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowRight'&&page<chapters.length-1)location.hash=page+2;
 if(e.key==='ArrowLeft'&&page)location.hash=page
});
window.addEventListener('hashchange',go);go();

