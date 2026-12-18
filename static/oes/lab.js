'use strict';
(async()=>{
 const $=id=>document.getElementById(id),P=window.ZGPhysics,S=window.ZGMassSurface;
 const guide=S.chooseGuide();
 if(guide)$('guide').append(guide);
 const data=await (await fetch('../data/ame2026.json')).json();
 $('source').textContent=data.source;
 const masses=new Map(data.rows.map(([z,a,el,v,e,est,se])=>[z+','+(a-z),P.primitive('AME2026:'+(z*1000+a-z),v,e,!!est,!!se)]));
 for(const [key,f] of Object.entries(S.paper))$('q').add(new Option(f.label+' / '+f.zh,key));
 $('q').add(new Option('Custom · N','custom'));
 $('q').value='oes_t_n';
 for(const [name,z,n,q] of [['Ca',20,28,'k'],['Ni',28,50,'r'],['Zr',40,59,'ro'],['Sn',50,83,'ro'],['Te',52,82,'t'],['Pb',82,126,'t'],['Po',84,126,'t'],['Rn',86,126,'t']]){
   const b=document.createElement('button');b.textContent=name+' '+n;b.onclick=()=>{$('z').value=z;$('n').value=n;$('q').value='oes_'+q+'_n';update()};
   $('examples').append(b,' ');
 }
 function custom(){
   const cells=new Map();
   for(const line of $('custom').value.trim().split(/\n/)){
     const a=line.trim().split(/[ ,]+/).map(Number),[z,n,w]=a;
     if(a.length!==3||![z,n].every(x=>Number.isInteger(x)&&Math.abs(x)<=30)||!Number.isFinite(w)||Math.abs(w)>1e4)throw Error('Use integer offsets within ±30 and finite weights up to 10000.');
     cells.set(z+','+n,[z,n,w+(cells.get(z+','+n)?.[2]||0)]);
   }
   const terms=[...cells.values()].filter(r=>r[2]!==0);
   if(!terms.length||terms.length>64)throw Error('Choose 1–64 nonzero terms.');
   return {terms,axis:'N',formula:'F = Σ wᵢ MEᵢ · fixed weights'};
 }
 let pending=false;
 P.setCovarianceEnabled(false);
 $('cov').checked=false;
 const get=(z,n)=>{const t=masses.get(z+','+n);return t&&(!t.est||$('est').checked)?t:null};
 function save(name,text){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }
 function draw(){
   const key=$('q').value,f=key==='custom'?custom():S.paper[key],Z=$('z').valueAsNumber,N=$('n').valueAsNumber;
   if(![Z,N].every(Number.isInteger)||!$('z').validity.valid||!$('n').validity.valid)throw Error('Enter integer Z and N within range.');
   const proton=f.axis==='Z',x=proton?Z:N;
   $('formula').textContent=f.explainEN?[f.label+' / '+f.zh,f.formula,f.explainEN,f.explainZH].join(' · '):f.formula;
   const useCov=$('cov').checked&&P.covarianceReady();
   function coverage(t){
     const c=P.covarianceCoverage(t);
     return !t?'—':useCov?c.covered+'/'+c.total:'off';
   }
   for(const [id,filter] of Object.entries(S.paper)){
     const t=S.evaluatePaper(id,Z,N,get),tr=$('allResults').insertRow();
     for(const a of [filter.label+' / '+filter.zh,t?t.v.toFixed(6)+(t.est?' #':''):'—',t?.e,t?.diagonal,t?.bound,coverage(t)])tr.insertCell().textContent=a??'—';
   }
   const calc=(z,n)=>{
     const sign=(f.neutronParity?n:f.protonParity?z:0)%2?-1:1;
     const rows=f.terms.map(([a,b,w])=>[z+a,n+b,w*sign,get(z+a,n+b)]);
     const value=P.combine(...rows.map(([a,b,w,t])=>[w,t]));
     const known=value&&rows.every(r=>Number.isFinite(r[3]?.e));
     const diag=known?Math.hypot(...rows.map(([a,b,w,t])=>w*t.e)):null;
     const bound=!known?null:rows.reduce((s,[a,b,w,t])=>s+Math.abs(w)*t.e,0);
     return {rows,value,bound,diag};
   };
   const {rows,value,bound,diag}=calc(Z,N);
   $('value').textContent=value?value.v.toFixed(5)+' keV'+(value.est?' #':''):'Missing or excluded input';
   $('error').textContent=bound==null?'Uncertainty unavailable':'σ diag = '+diag.toFixed(5)+' keV · σ ≤ '+bound.toFixed(5)+' keV · selected σ = '+(value.e??'—')+' keV · AMDC '+coverage(value)+' · '+value.uncertainty_model;
   $('terms').replaceChildren();
   for(const [z,n,w,t] of rows){
     const tr=$('terms').insertRow();
     for(const s of [z,n,w,t?t.v+(t.est?' #':''):'—',t?.e??'—',t?String(t.v*w):'—'])tr.insertCell().textContent=s;
   }
   const k=$('row').valueAsNumber-1,shift=$('shift').valueAsNumber;
   $('effect').textContent=rows[k]&&Number.isFinite(shift)&&value?'ΔF = '+rows[k][2]*shift+' keV (hypothetical)':'Select an available row';
   const pts=[];
   for(let i=0;i<=(proton?118:300);i++){
     const z=proton?i:Z,n=proton?N:i;
     if(!masses.has(z+','+n))continue;
     const v=calc(z,n);
     if(v.value)pts.push([i,v.value.v,v.value.e,v.bound,z,n,+v.value.est,v.diag,coverage(v.value),useCov?'AMDC+independent-uncovered':'diagonal']);
   }
   const title=(f.label||key)+' · '+(proton?'N = '+N:'Z = '+Z);
   $('axis').textContent=title+' · '+pts.length+' points';
   if(!pts.length)return;
   const min=pts[0][0],max=pts.at(-1)[0],lim=Math.max(1,...pts.map(p=>Math.abs(p[1])+(p[2]??0)));
   const X=i=>95+640*(i-min)/Math.max(1,max-min),Y=v=>130-95*v/lim;
   let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 770 290" font-family="sans-serif" font-size="13"><text x="10" y="16">'+title+' · keV · AME2026</text><path d="M88 30V234 M88 130H747" stroke="#718291"/>';
   for(const y of [-lim,0,lim])svg+='<text x="82" text-anchor="end" y="'+(Y(y)+4)+'">'+y.toFixed(1)+'</text>';
   for(const [i,v,e] of pts){
     const a=X(i),b=Y(v);
     if(e!=null)svg+='<path stroke="#344754" d="M'+a+' '+Y(v-e)+'V'+Y(v+e)+'"/>';
     svg+='<g transform="translate('+a+' '+b+')"><title>'+i+' · '+v+' keV</title>'+(i%2?'<path d="M0 -5L5 4H-5Z" fill="#b64a19"/>':'<circle r="4" fill="#155c93"/>')+(i===x?'<circle r="8" fill="none" stroke="#172e42"/>':'')+'</g>';
     if((i-min)%Math.max(1,Math.ceil((max-min)/12))===0)svg+='<text text-anchor="middle" x="'+a+'" y="251">'+i+'</text>';
   }
   $('plot').innerHTML=svg+'<text x="95" y="278">'+f.axis+' · blue circles = even · orange triangles = odd · bars = '+(useCov?'AMDC + uncovered diagonal':'diagonal')+' σ</text></svg>';
   $('save').onclick=()=>save(key+'.csv','anchor,value_keV,selected_sigma_keV,bound_keV,Z,N,extrapolated,diagonal_keV,AMDC_covered_over_total,mode,filter,edition,offsets_Z_N_w_before_parity\n'+pts.map(p=>[...p,key,'AME2026',f.terms.map(t=>t.join(' ')).join('|')].join(',')).join('\n'));
   $('svg').onclick=()=>save(key+'.svg',$('plot').innerHTML);
 }
 function update(){
   for(const id of ['allResults','terms','value','effect','formula','error','plot','axis'])$(id).replaceChildren();
   for(const id of ['save','svg'])$(id).disabled=true;
   if(pending)return;
   try{draw();if($('plot').firstChild)for(const id of ['save','svg'])$(id).disabled=false}
   catch(e){$('error').textContent=e.message}
 }
 document.addEventListener('input',async event=>{
   if(event?.target===$('cov')){
     if($('cov').checked&&!P.covarianceReady()){
       pending=true;$('cov').disabled=true;$('status').textContent='Checking AMDC matrix…';update();
       const ok=await P.ensureCovariance('https://gezhuang0717.github.io/data/ame2026.json');
       pending=false;$('cov').disabled=false;
       if(!ok){$('cov').checked=false;$('status').textContent='AMDC unavailable · diagonal only';P.setCovarianceEnabled(false);update();return}
     }
     P.setCovarianceEnabled($('cov').checked);
     $('status').textContent=$('cov').checked?'AMDC on · covered inputs only':'Independent inputs';
   }
   update();
 });update();
})().catch(e=>{document.getElementById('value').textContent=e.message});
