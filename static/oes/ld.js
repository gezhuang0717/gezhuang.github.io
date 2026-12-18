/* LD5/LD9 fixed-exponent OLS, using scaled reorthogonalized QR (not normal equations). */
(function(host){
'use strict';
const basis=(z,n,p,k)=>{const a=z+n,i=(n-z)/a,r=Math.cbrt(a),x=[a,-r*r,-z*(z-1)/r,-a*i*i,(1-z%2-n%2)*a**(-p)];return k===5?x:x.concat(r*r*i*i,-Math.abs(i),z*z/a,-r)};
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),rms=x=>x.length?Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length):null;
function solve(X,y){
 const k=X[0].length,Q=[],R=Array.from({length:k},()=>Array(k).fill(0)),norm=[];
 for(let j=0;j<k;j++){const v=X.map(row=>row[j]),scale=Math.sqrt(dot(v,v));if(!(scale>0))throw Error('Zero design column');norm[j]=scale;for(let i=0;i<v.length;i++)v[i]/=scale;
  for(let pass=0;pass<2;pass++)for(let h=0;h<j;h++){const d=dot(Q[h],v);R[h][j]+=d;for(let i=0;i<v.length;i++)v[i]-=d*Q[h][i];}
  const d=Math.sqrt(dot(v,v));if(!(d>1e-10))throw Error('Rank-deficient design');R[j][j]=d;Q.push(v.map(x=>x/d));}
 const c=Q.map(q=>dot(q,y)),b=Array(k).fill(0);for(let j=k-1;j>=0;j--){let d=c[j];for(let h=j+1;h<k;h++)d-=R[j][h]*b[h];b[j]=d/R[j][j];}return b.map((x,j)=>x/norm[j]);
}
function fit(rows,p,k){const X=rows.map(r=>basis(r.z,r.n,p,k)),y=rows.map(r=>r.B),a=solve(X,y);return {p,k,a,res:rows.map((r,i)=>dot(X[i],a)-r.B),rms:rms(rows.map((r,i)=>dot(X[i],a)-r.B))};}
function measured(data,min){
 const h=data.rows.find(r=>r[0]===1&&r[1]===1)[3],n=data.rows.find(r=>r[0]===0&&r[1]===1)[3];
 return data.rows.filter(r=>r[0]>=min&&r[1]-r[0]>=min&&Number.isFinite(r[3])&&!r[5]&&!r[6]).map(r=>({z:r[0],n:r[1]-r[0],B:(r[0]*h+(r[1]-r[0])*n-r[3])/1000,me:r[3],sigma:r[4]}));
}
const api={basis,solve,fit,measured,rms,dot};if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
const $=id=>document.getElementById(id),S=host.ZGMassSurface,P=host.ZGPhysics,zh=new URLSearchParams(location.search).get('lang')==='zh',T=(en,cn)=>zh?cn:en;
document.documentElement.lang=zh?'zh':'en';document.title=T('LD5 / LD9 — liquid-drop fit laboratory','LD5 / LD9 液滴质量拟合实验室');
for(const el of document.querySelectorAll('[data-en]'))el.textContent=el.dataset[zh?'zh':'en'];
let data,rows,f5,f9,points=[],L=1,selectedFilter='oes_ro_n';
const labels=[['Volume','体积'],['Surface','表面'],['Coulomb','库仑'],['Bulk symmetry','体对称'],['Pairing','配对'],['Surface symmetry','表面对称'],['Wigner','Wigner 项'],['Charge diffuseness','电荷弥散'],['Curvature','曲率']];
const fmt=(x,n=4)=>Number.isFinite(x)?x.toFixed(n):'—';
function drawing(id){const c=$(id),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.font='17px system-ui';g.fillStyle='#172e42';return [c,g];}
function map(id,index){const [c,g]=drawing(id),x=n=>52+n/180*(c.width-80),y=z=>c.height-47-z/115*(c.height-90);g.strokeStyle='#cbd5df';g.lineWidth=1;
 for(let n=0;n<=180;n+=20){g.fillText(n,x(n)-9,c.height-24);g.beginPath();g.moveTo(x(n),40);g.lineTo(x(n),c.height-47);g.stroke();}
 for(let z=0;z<=100;z+=20){g.fillText(z,10,y(z)+5);g.beginPath();g.moveTo(52,y(z));g.lineTo(c.width-28,y(z));g.stroke();}
 for(const r of points){const v=r[index],t=Math.min(1,Math.abs(v)/L),tone=v<0?[24,90,160]:[185,55,35],col=tone.map(a=>Math.round(250+(a-250)*t));g.fillStyle='rgb('+col.join(',')+')';g.fillRect(x(r.n)-2.4,y(r.z)-2.4,4.8,4.8);}
 const z=+$('z').value,n=+$('n').value;g.strokeStyle='#161616';g.lineWidth=2;g.strokeRect(x(n)-6,y(z)-6,12,12);
 const grad=g.createLinearGradient(175,0,c.width-125,0);grad.addColorStop(0,'#185aa0');grad.addColorStop(.5,'#fafafa');grad.addColorStop(1,'#b93723');g.fillStyle=grad;g.fillRect(175,14,c.width-300,10);g.fillStyle='#172e42';g.fillText('−'+L.toFixed(1),112,25);g.fillText('+'+L.toFixed(1)+' MeV',c.width-122,25);g.fillText('N',c.width-25,c.height-8);g.fillText('Z',12,25);
 c.onclick=e=>{const b=c.getBoundingClientRect(),nx=(e.clientX-b.left)*c.width/b.width,ny=(e.clientY-b.top)*c.height/b.height;let best=null,d=100;for(const r of points){const dd=(nx-x(r.n))**2+(ny-y(r.z))**2;if(dd<d){best=r;d=dd;}}if(best){$('z').value=best.z;$('n').value=best.n;render();}};
}
function termChart(z,n){const [c,g]=drawing('contributions'),a=basis(z,n,f5.p,5).map((x,i)=>x*f5.a[i]),b=basis(z,n,f9.p,9).map((x,i)=>x*f9.a[i]),mx=Math.max(...a.map(Math.abs),...b.map(Math.abs),1),zero=520,scale=360/mx;g.strokeStyle='#8194a0';g.beginPath();g.moveTo(zero,20);g.lineTo(zero,320);g.stroke();
 for(let i=0;i<9;i++){g.fillStyle='#172e42';g.fillText(labels[i][zh?1:0],8,34+i*32);for(const [v,col,dy] of [[a[i],'#12668b',0],[b[i],'#b54831',11]])if(Number.isFinite(v)){g.fillStyle=col;g.fillRect(zero+Math.min(0,v*scale),20+i*32+dy,Math.max(1,Math.abs(v)*scale),9);g.fillText(fmt(v,1),v>=0?zero+v*scale+5:zero+v*scale-65,29+i*32+dy);}}
}
function filterErrors(q){
 if(q==='me')return points.map(r=>({...r,e5:-1000*r.r5,e9:-1000*r.r9}));
 const pmap=new Map(points.map(r=>[r.z+','+r.n,r]));
 const out=[];
 for(const r of points){const f=S.paper[q],terms=f.terms.map(([dz,dn,w])=>[pmap.get((r.z+dz)+','+(r.n+dn)),w]);if(terms.some(t=>!t[0]))continue;
 const sign=(f.neutronParity?r.n:f.protonParity?r.z:0)%2?-1:1;
 // Atomic mass-excess error is minus binding error; keV.
 const e=k=>-1000*sign*terms.reduce((s,[x,w])=>s+x[k]*w,0);out.push({...r,e5:e('r5'),e9:e('r9')});}return out;
}
function chain(q){const all=filterErrors(q),proton=S.paper[q]?.axis==='Z',par=r=>(proton?r.z:r.n)%2;
 const stats=(a,k)=>rms(a.map(r=>r[k]));$('localRms').textContent=fmt(stats(all,'e5'),1)+' → '+fmt(stats(all,'e9'),1);
 $('parity').textContent=T('Complete stencils: ','完整质量组合：')+all.length+' · '+T('Even: ','偶数：')+fmt(stats(all.filter(r=>!par(r)),'e5'),1)+' / '+fmt(stats(all.filter(r=>!par(r)),'e9'),1)+' · '+T('Odd: ','奇数：')+fmt(stats(all.filter(par),'e5'),1)+' / '+fmt(stats(all.filter(par),'e9'),1)+' keV';
 const [c,g]=drawing('chain'),idx=proton?'z':'n',fixed=proton?'n':'z',v=+$(fixed).value,rs=all.filter(r=>r[fixed]===v).sort((a,b)=>a[idx]-b[idx]);
 if(!rs.length){g.fillText(T('No complete stencils for this chain','该核素链无完整质量组合'),30,40);return;}
 const lo=rs[0][idx],hi=rs.at(-1)[idx],m=Math.max(1,...rs.flatMap(r=>[Math.abs(r.e5),Math.abs(r.e9)]))*1.12,x=n=>70+(n-lo)/(hi-lo||1)*(c.width-100),y=a=>c.height/2-a/m*(c.height/2-35);
 g.strokeStyle='#aab9c5';for(const val of [-m,0,m]){g.beginPath();g.moveTo(70,y(val));g.lineTo(c.width-30,y(val));g.stroke();g.fillStyle='#172e42';g.fillText(fmt(val,0),10,y(val)+4);}
 for(let n=lo;n<=hi;n+=Math.max(1,Math.ceil((hi-lo)/12)))g.fillText(n,x(n)-8,c.height-12);
 for(const [key,col] of [['e5','#12668b'],['e9','#b54831']]){g.strokeStyle=col;g.fillStyle=col;g.lineWidth=2;let prev=null;for(const r of rs){if(prev&&r[idx]===prev[idx]+1){g.beginPath();g.moveTo(x(prev[idx]),y(prev[key]));g.lineTo(x(r[idx]),y(r[key]));g.stroke();}g.beginPath();g.arc(x(r[idx]),y(r[key]),3.4,0,Math.PI*2);g.fill();prev=r;}}
 g.fillStyle='#172e42';g.fillText((proton?'N':'Z')+' = '+v+' · '+(S.paper[q]?.symbol||T('Mass excess','质量过剩'))+' · keV',75,23);g.fillText(proton?'Z':'N',c.width-20,c.height-12);
}
function landscape(){if(!points.length)return;const [c,g]=drawing('landscape'),az=+$('azimuth').value*Math.PI/180,el=+$('elevation').value*Math.PI/180,k=$('land-model').value;
 const project=(n,z,v)=>{const a=(n-85)/90,b=(z-55)/60,h=v/L,u=a*Math.cos(az)-b*Math.sin(az),w=a*Math.sin(az)+b*Math.cos(az);return [c.width/2+u*270,c.height/2+(w*Math.sin(el)-h*Math.cos(el))*155,w*Math.cos(el)+h*Math.sin(el)];};
 const line=(a,b)=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();};g.strokeStyle='#b9c9d2';for(let n=0;n<=180;n+=20)line(project(n,0,0),project(n,110,0));for(let z=0;z<=110;z+=20)line(project(0,z,0),project(180,z,0));
 const cells=points.map(r=>({r,pt:project(r.n,r.z,r[k])})).sort((a,b)=>b.pt[2]-a.pt[2]);for(const {r,pt} of cells){const t=Math.min(1,Math.abs(r[k])/L),tone=r[k]<0?[24,90,160]:[185,55,35];g.fillStyle='rgb('+tone.map(a=>Math.round(235+(a-235)*(.3+.7*t))).join(',')+')';g.beginPath();g.arc(pt[0],pt[1],2.7,0,Math.PI*2);g.fill();}
 g.strokeStyle='#172e42';g.lineWidth=2;const o=project(0,0,0),axes=[[project(180,0,0),'N'],[project(0,110,0),'Z'],[project(0,0,L),T('B residual (MeV)','B 残差（MeV）')]];for(const [a,t] of axes){line(o,a);g.fillStyle='#172e42';g.fillText(t,a[0]+5,a[1]-5);}g.fillText((k==='r5'?'LD5':'LD9')+' · '+T('common scale ±','统一尺度 ±')+fmt(L,1)+' MeV',20,24);}
function render(){if(!f5)return;const z=+$('z').value,n=+$('n').value;if(!Number.isInteger(z)||!Number.isInteger(n)||z<1||n<1)return;const a=basis(z,n,f5.p,5),b=basis(z,n,f9.p,9),r=points.find(r=>r.z===z&&r.n===n);
 $('binding').textContent='Z='+z+' · N='+n+' · '+T('Binding B (MeV): ','结合能 B（MeV）：')+'LD5 '+fmt(dot(a,f5.a),3)+' · LD9 '+fmt(dot(b,f9.a),3)+' · AME '+fmt(r?.B,3);
 $('terms').replaceChildren();labels.forEach((l,i)=>{const tr=$('terms').insertRow();[l[zh?1:0],fmt(f5.a[i]),fmt(f9.a[i]),fmt(a[i]*f5.a[i]),fmt(b[i]*f9.a[i])].forEach(x=>tr.insertCell().textContent=x);});
 map('map5','r5');map('map9','r9');termChart(z,n);chain($('q').value);landscape();
}
function run(){try{const p=+$('p9').value,min=+$('min').value;if(!Number.isFinite(p)||p<0||p>1||!Number.isInteger(min)||min<1||min>40)throw Error(T('Invalid fit settings','拟合设置无效'));rows=measured(data,min);const a=fit(rows,.5,5),b=fit(rows,p,9);f5=a;f9=b;points=rows.map((r,i)=>({...r,r5:a.res[i],r9:b.res[i]}));L=Math.max(1,...points.flatMap(r=>[Math.abs(r.r5),Math.abs(r.r9)]));$('rms5').textContent=fmt(a.rms,3);$('rms9').textContent=fmt(b.rms,3);$('status').textContent=T('Fitted ','已拟合 ')+rows.length+T(' measured ground-state masses · equal weights · p₉ = ',' 个非外推基态质量 · 等权 · p₉ = ')+p;render();}catch(e){$('status').textContent=e.message;}}
function download(sep,ext){const data=[['Z','N','B_AME_MeV','ME_AME_keV','sigma_ME_keV','B_LD5_minus_AME_MeV','B_LD9_minus_AME_MeV','p5','p9'],...points.map(r=>[r.z,r.n,r.B,r.me,r.sigma,r.r5,r.r9,f5.p,f9.p])].map(r=>r.join(sep)).join('\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));a.download='AME2026_LD5_LD9.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
(async()=>{try{$('q').add(new Option(T('Mass excess','质量过剩'),'me'));for(const [q,f] of Object.entries(S.paper))$('q').add(new Option(zh?f.symbol+' · '+f.zh:f.symbol+' · '+f.en,q));$('q').value=selectedFilter;const response=await fetch('../data/ame2026.json');if(!response.ok)throw Error('AME2026 HTTP '+response.status);data=await response.json();$('fit').onclick=run;$('reset').onclick=()=>{$('p9').value=.365;$('min').value=8;run()};for(const id of ['z','n','q'])$(id).onchange=render;for(const id of ['land-model','azimuth','elevation'])$(id).oninput=landscape;for(const [id,z,n] of [['sn',50,82],['pb',82,126],['ni',28,28]])$(id).onclick=()=>{$('z').value=z;$('n').value=n;render()};$('csv').onclick=()=>download(',','csv');$('txt').onclick=()=>download('\t','txt');run();}catch(e){$('status').textContent=e.message;}})();
})(typeof window!=='undefined'?window:globalThis);