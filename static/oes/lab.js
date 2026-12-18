'use strict';
(async()=>{
 const $=id=>document.getElementById(id),P=window.ZGPhysics,S=window.ZGMassSurface;
 const zh=document.documentElement?.lang?.startsWith('zh');
 const dictionary={"Odd–even mass differences": "奇偶交错与质量差", "Chart of nuclides": "核素图", "Ground-state atomic mass excesses": "基态原子质量过剩", "Filter": "滤波器", "Include # extrapolations": "纳入标有 # 的外推值", "Include AMDC covariance": "使用 AMDC 协方差", "Independent inputs": "输入相互独立", "Loading…": "加载中…", "All 16 results · keV": "全部 16 项结果 · keV", "Value": "数值", "σ selected": "所选 σ", "σ diagonal": "独立输入下的 σ", "Bound": "上界", "AMDC inputs": "AMDC 覆盖数", "Diagonal σ assumes independent inputs. The bound allows arbitrary correlations. Neither includes a microscopic model error.": "对角误差假定输入相互独立，上界允许任意相关性。二者均不包含微观模型误差。", "Test a mass shift": "模拟质量变化", "Shift input row": "选择输入行", "by keV": "变化量（keV）", "Custom sum of mass excesses (one ΔZ ΔN weight per line)": "自定义质量过剩加权和（每行输入 ΔZ ΔN 权重）", "Choose Custom to apply fixed weights. No automatic parity factor. Repeated inputs are merged.": "选择自定义后使用固定权重。不会自动乘以奇偶因子。重复项将合并。", "Blue circles · even / orange triangles · odd. Vertical bars show the selected σ. Uncovered inputs are treated independently. Coordinates indicate anchors, including for half-step quantities.": "蓝色圆点表示偶数，橙色三角表示奇数。误差棒表示所选 σ，未覆盖输入按独立处理。半步量也用整数锚点标记。", "Export chain CSV": "导出链数据 CSV", "Save SVG": "保存 SVG", "Atomic mass excess (keV)": "原子质量过剩（keV）", "Custom · N": "自定义 · N", "Use integer offsets within ±30 and finite weights up to 10000.": "偏移量须为 ±30 以内的整数，权重绝对值不超过 10000。", "Choose 1–64 nonzero terms.": "选择 1 至 64 个非零项。", "Enter integer Z and N within range.": "请输入范围内的整数 Z 和 N。", "Missing or excluded input": "输入缺失或已排除", "Uncertainty unavailable": "无法计算不确定度", "Select an available row": "请选择可用的输入行", "Checking AMDC matrix…": "正在核对 AMDC 矩阵…", "AMDC unavailable · diagonal only": "AMDC 不可用，仅计算对角误差", "AMDC on · covered inputs only": "已启用 AMDC，仅用于矩阵覆盖的输入"};
 const trText=t=>zh&&dictionary[t]||t;
 if(zh){
   document.title='奇偶交错与质量差';
   const walk=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
   while(walk.nextNode()){
     const el=walk.currentNode,key=el.data.trim().replace(/\s+/g,' ');
     if(dictionary[key])el.data=' '+dictionary[key]+' ';
   }
 }
 const guide=S.chooseGuide();
 if(guide)$('guide').append(guide);
 const data=await (await fetch('../data/ame2026.json')).json();
 $('source').textContent=data.source;
 const masses=new Map(data.rows.map(([z,a,el,v,e,est,se])=>[z+','+(a-z),P.primitive('AME2026:'+(z*1000+a-z),v,e,!!est,!!se)]));
 for(const [key,f] of Object.entries(S.paper))$('q').add(new Option(f.label,key));
 $('q').add(new Option(trText('Custom · N'),'custom'));
 $('q').value='oes_t_n';
 for(const [name,z,n,q] of [['Ca',20,28,'k'],['Ni',28,50,'r'],['Zr',40,59,'ro'],['Sn',50,83,'ro'],['Te',52,82,'t'],['Pb',82,126,'t'],['Po',84,126,'t'],['Rn',86,126,'t']]){
   const b=document.createElement('button');b.textContent=name+' '+n;b.onclick=()=>{$('z').value=z;$('n').value=n;$('q').value='oes_'+q+'_n';update()};
   $('examples').append(b,' ');
 }
 function custom(){
   const cells=new Map();
   for(const line of $('custom').value.trim().split(/\n/)){
     const a=line.trim().split(/[ ,]+/).map(Number),[z,n,w]=a;
     if(a.length!==3||![z,n].every(x=>Number.isInteger(x)&&Math.abs(x)<=30)||!Number.isFinite(w)||Math.abs(w)>1e4)throw Error(trText('Use integer offsets within ±30 and finite weights up to 10000.'));
     cells.set(z+','+n,[z,n,w+(cells.get(z+','+n)?.[2]||0)]);
   }
   const terms=[...cells.values()].filter(r=>r[2]!==0);
   if(!terms.length||terms.length>64)throw Error(trText('Choose 1–64 nonzero terms.'));
   return {terms,axis:'N',formula:zh?'F = Σ wᵢ MEᵢ · 固定权重':'F = Σ wᵢ MEᵢ · fixed weights'};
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
   if(![Z,N].every(Number.isInteger)||!$('z').validity.valid||!$('n').validity.valid)throw Error(trText('Enter integer Z and N within range.'));
   const proton=f.axis==='Z',x=proton?Z:N;
   $('formula').textContent=f.explainEN?[f.label,f.formula,f.explanation,f.inputs].join('\n'):f.formula;
   const useCov=$('cov').checked&&P.covarianceReady();
   function coverage(t){
     const c=P.covarianceCoverage(t);
     return !t?'—':useCov?c.covered+'/'+c.total:S.words[8];
   }
   for(const [id,filter] of Object.entries(S.paper)){
     const t=S.evaluatePaper(id,Z,N,get),tr=$('allResults').insertRow();
     for(const a of [filter.label,t?t.v.toFixed(6)+(t.est?' #':''):'—',t?.e,t?.diagonal,t?.bound,coverage(t)])tr.insertCell().textContent=a??'—';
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
   $('value').textContent=value?value.v.toFixed(5)+' keV'+(value.est?' #':''):trText('Missing or excluded input');
   $('error').textContent=bound==null?trText('Uncertainty unavailable'):S.words[6]+' = '+diag.toFixed(5)+' keV · σ ≤ '+bound.toFixed(5)+(zh?' keV · 所选 σ = ':' keV · selected σ = ')+(value.e??'—')+' keV · AMDC '+coverage(value);
   $('terms').replaceChildren();
   for(const [z,n,w,t] of rows){
     const tr=$('terms').insertRow();
     for(const s of [z,n,w,t?t.v+(t.est?' #':''):'—',t?.e??'—',t?String(t.v*w):'—'])tr.insertCell().textContent=s;
   }
   const k=$('row').valueAsNumber-1,shift=$('shift').valueAsNumber;
   $('effect').textContent=rows[k]&&Number.isFinite(shift)&&value?'ΔF = '+rows[k][2]*shift+(zh?' keV（模拟）':' keV (hypothetical)'):trText('Select an available row');
   const pts=[];
   for(let i=0;i<=(proton?118:300);i++){
     const z=proton?i:Z,n=proton?N:i;
     if(!masses.has(z+','+n))continue;
     const v=calc(z,n);
     if(v.value)pts.push([i,v.value.v,v.value.e,v.bound,z,n,+v.value.est,v.diag,coverage(v.value),useCov?'AMDC+independent-uncovered':'diagonal']);
   }
   const title=(f.label||key)+' · '+(proton?'N = '+N:'Z = '+Z);
   $('axis').textContent=title+' · '+pts.length+(zh?' 个点':' points');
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
   $('plot').innerHTML=svg+'<text x="95" y="278">'+f.axis+(zh?' · 蓝色圆点为偶数 · 橙色三角为奇数 · 误差棒为 ':' · blue circles = even · orange triangles = odd · bars = ')+(useCov?(zh?'AMDC + 未覆盖项对角误差':'AMDC + uncovered diagonal'):(zh?'对角误差':'diagonal'))+' σ</text></svg>';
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
       pending=true;$('cov').disabled=true;$('status').textContent=trText('Checking AMDC matrix…');update();
       const ok=await P.ensureCovariance('https://gezhuang0717.github.io/data/ame2026.json');
       pending=false;$('cov').disabled=false;
       if(!ok){$('cov').checked=false;$('status').textContent=trText('AMDC unavailable · diagonal only');P.setCovarianceEnabled(false);update();return}
     }
     P.setCovarianceEnabled($('cov').checked);
     $('status').textContent=$('cov').checked?trText('AMDC on · covered inputs only'):trText('Independent inputs');
   }
   update();
 });update();
})().catch(e=>{document.getElementById('value').textContent=e.message});
