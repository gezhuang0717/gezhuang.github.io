'use strict';
(async()=>{
 const $=id=>document.getElementById(id),P=window.ZGPhysics,S=window.ZGMassSurface;
 const lang=document.documentElement?.lang?.split('-')[0]||'en';
 const keys=["Odd–even mass differences", "Chart of nuclides", "Ground-state atomic mass excesses", "Filter", "Include # extrapolations", "Include AMDC covariance", "Independent inputs", "Loading…", "All 16 results · keV", "Value", "σ selected", "σ diagonal", "Bound", "AMDC inputs", "Diagonal σ assumes independent inputs. The bound allows arbitrary correlations. Neither includes a microscopic model error.", "Test a mass shift", "Shift input row", "by keV", "Custom sum of mass excesses (one ΔZ ΔN weight per line)", "Choose Custom to apply fixed weights. No automatic parity factor. Repeated inputs are merged.", "Blue circles · even / orange triangles · odd. Vertical bars show the selected σ. Uncovered inputs are treated independently. Coordinates indicate anchors, including for half-step quantities.", "Export chain CSV", "Save SVG", "Atomic mass excess (keV)", "Custom · N", "Use integer offsets within ±30 and finite weights up to 10000.", "Choose 1–64 nonzero terms.", "Enter integer Z and N within range.", "Missing or excluded input", "Uncertainty unavailable", "Select an available row", "Checking AMDC matrix…", "AMDC unavailable · diagonal only", "AMDC on · covered inputs only", "fixed weights", "hypothetical", "points", "blue circles = even · orange triangles = odd · bars", "diagonal", "Home"];
 const translations={
  "zh": [
    "奇偶交错与质量差",
    "核素图",
    "基态原子质量过剩",
    "滤波器",
    "纳入标有 # 的外推值",
    "使用 AMDC 协方差",
    "输入相互独立",
    "加载中…",
    "全部 16 项结果 · keV",
    "数值",
    "所选 σ",
    "独立输入下的 σ",
    "上界",
    "AMDC 覆盖数",
    "对角误差假定输入相互独立，上界允许任意相关性。二者均不包含微观模型误差。",
    "模拟质量变化",
    "选择输入行",
    "变化量（keV）",
    "自定义质量过剩加权和（每行输入 ΔZ ΔN 权重）",
    "选择自定义后使用固定权重。不会自动乘以奇偶因子。重复项将合并。",
    "蓝色圆点表示偶数，橙色三角表示奇数。误差棒表示所选 σ，未覆盖输入按独立处理。半步量也用整数锚点标记。",
    "导出链数据 CSV",
    "保存 SVG",
    "原子质量过剩（keV）",
    "自定义 · N",
    "偏移量须为 ±30 以内的整数，权重绝对值不超过 10000。",
    "选择 1 至 64 个非零项。",
    "请输入范围内的整数 Z 和 N。",
    "输入缺失或已排除",
    "无法计算不确定度",
    "请选择可用的输入行",
    "正在核对 AMDC 矩阵…",
    "AMDC 不可用，仅计算对角误差",
    "已启用 AMDC，仅用于矩阵覆盖的输入",
    "固定权重",
    "模拟",
    "个点",
    "蓝色圆点为偶数 · 橙色三角为奇数 · 误差棒",
    "对角误差",
    "主页"
  ],
  "de": [
    "Gerade-Ungerade-Massendifferenzen",
    "Nuklidkarte",
    "Atomare Massenexzesse im Grundzustand",
    "Filter",
    "Extrapolationen (#) einbeziehen",
    "AMDC-Kovarianz verwenden",
    "Unabhängige Eingaben",
    "Lädt…",
    "Alle 16 Ergebnisse · keV",
    "Wert",
    "Gewähltes σ",
    "Diagonales σ",
    "Obergrenze",
    "AMDC-Eingaben",
    "Das diagonale σ setzt unabhängige Eingaben voraus. Die Obergrenze erlaubt beliebige Korrelationen. Modellfehler sind nicht enthalten.",
    "Massenverschiebung testen",
    "Eingabezeile",
    "Änderung in keV",
    "Eigene Summe der Massenexzesse (ΔZ ΔN Gewicht je Zeile)",
    "Eigene Gewichte sind fest. Kein automatischer Paritätsfaktor. Mehrfache Eingaben werden zusammengefasst.",
    "Blaue Kreise für gerade, orange Dreiecke für ungerade Werte. Balken zeigen das gewählte σ. Nicht erfasste Eingaben sind unabhängig. Auch halbe Schritte verwenden ganzzahlige Bezugspunkte.",
    "Kette als CSV exportieren",
    "SVG speichern",
    "Atomarer Massenexzess (keV)",
    "Eigene Summe · N",
    "Ganzzahlige Abstände bis ±30 und endliche Gewichte bis 10000 verwenden.",
    "1–64 Terme ungleich null wählen.",
    "Ganzzahlige Z und N im gültigen Bereich eingeben.",
    "Eingabe fehlt oder ausgeschlossen",
    "Unsicherheit fehlt",
    "Verfügbare Zeile wählen",
    "AMDC-Matrix wird geprüft…",
    "AMDC nicht verfügbar · nur Diagonale",
    "AMDC aktiv · nur erfasste Eingaben",
    "Feste Gewichte",
    "Hypothese",
    "Punkte",
    "Blau gerade · Orange ungerade · Balken",
    "Diagonale",
    "Startseite"
  ],
  "fi": [
    "Parillisten ja parittomien ytimien massaerot",
    "Nuklidikartta",
    "Perustilan atomien massaylijäämät",
    "Suodatin",
    "Sisällytä ekstrapolaatiot (#)",
    "Käytä AMDC-kovarianssia",
    "Riippumattomat arvot",
    "Ladataan…",
    "Kaikki 16 tulosta · keV",
    "Arvo",
    "Valittu σ",
    "Diagonaalinen σ",
    "Yläraja",
    "AMDC-arvot",
    "Diagonaalinen σ olettaa arvot riippumattomiksi. Yläraja sallii kaikki korrelaatiot. Mallivirhe ei sisälly arvioihin.",
    "Kokeile massan muutosta",
    "Muutettava rivi",
    "Muutos (keV)",
    "Massaylijäämien oma summa (ΔZ ΔN paino kullekin riville)",
    "Omat painot ovat kiinteitä. Ei automaattista pariteettikerrointa. Toistuvat arvot yhdistetään.",
    "Siniset ympyrät kuvaavat parillisia ja oranssit kolmiot parittomia arvoja. Janat näyttävät valitun σ:n. Puuttuvat kovarianssit oletetaan nolliksi. Puoliaskeleet näytetään kokonaislukukohdissa.",
    "Vie ketju CSV-muodossa",
    "Tallenna SVG",
    "Atomin massaylijäämä (keV)",
    "Oma summa · N",
    "Käytä kokonaislukusiirtymiä ±30 ja äärellisiä painoja enintään 10000.",
    "Valitse 1–64 nollasta poikkeavaa termiä.",
    "Anna sallitut kokonaisluvut Z ja N.",
    "Arvo puuttuu tai on rajattu pois",
    "Epävarmuus puuttuu",
    "Valitse käytettävissä oleva rivi",
    "Tarkistetaan AMDC-matriisia…",
    "AMDC ei käytettävissä · vain diagonaali",
    "AMDC käytössä · vain tunnetut arvot",
    "Kiinteät painot",
    "Oletus",
    "pistettä",
    "Sininen parillinen · Oranssi pariton · Janat",
    "Diagonaali",
    "Etusivu"
  ],
  "fr": [
    "Différences de masse pair-impair",
    "Carte des noyaux",
    "Excès de masse atomique à l’état fondamental",
    "Filtre",
    "Inclure les extrapolations (#)",
    "Inclure la covariance AMDC",
    "Entrées indépendantes",
    "Chargement…",
    "Les 16 résultats · keV",
    "Valeur",
    "σ choisi",
    "σ diagonal",
    "Borne supérieure",
    "Entrées AMDC",
    "Le σ diagonal suppose des entrées indépendantes. La borne permet toute corrélation. Les erreurs de modèle sont exclues.",
    "Simuler un décalage de masse",
    "Ligne à modifier",
    "Variation en keV",
    "Somme personnalisée des excès de masse (ΔZ ΔN poids par ligne)",
    "Les poids sont fixes, sans facteur de parité automatique. Les entrées répétées sont regroupées.",
    "Cercles bleus pour les valeurs paires, triangles orange pour les impaires. Les barres indiquent le σ choisi. Les entrées non couvertes sont indépendantes. Les demi-pas sont repérés aux coordonnées entières.",
    "Exporter la chaîne en CSV",
    "Enregistrer le SVG",
    "Excès de masse atomique (keV)",
    "Somme personnalisée · N",
    "Utiliser des décalages entiers de ±30 au plus et des poids finis jusqu’à 10000.",
    "Choisir 1 à 64 termes non nuls.",
    "Saisir Z et N entiers dans les limites.",
    "Entrée absente ou exclue",
    "Incertitude indisponible",
    "Choisir une ligne disponible",
    "Vérification de la matrice AMDC…",
    "AMDC indisponible · diagonale seule",
    "AMDC active · entrées couvertes uniquement",
    "Poids fixes",
    "Hypothèse",
    "points",
    "Bleu pair · Orange impair · Barres",
    "Diagonale",
    "Accueil"
  ],
  "ja": [
    "質量差の奇偶効果",
    "核図表",
    "基底状態の原子質量過剰",
    "フィルター",
    "外挿値（#）を含める",
    "AMDC 共分散を含める",
    "独立な入力",
    "読み込み中…",
    "全16件の結果 · keV",
    "値",
    "選択したσ",
    "対角成分のσ",
    "上限",
    "AMDC 入力",
    "対角成分のσでは独立性を仮定し、上限は任意の相関を許します。模型誤差は含みません。",
    "質量変化を試す",
    "入力行",
    "変化量（keV）",
    "質量過剰の重み付き和（各行に ΔZ ΔN 重み）",
    "重みは固定です。偶奇因子を自動適用せず、重複入力は統合します。",
    "青丸は偶数、橙色の三角は奇数です。誤差棒は選択したσを示します。行列にない入力は独立とします。半整数位置でも整数の基準点を示します。",
    "系列を CSV で出力",
    "SVG を保存",
    "原子質量過剰（keV）",
    "任意の和 · N",
    "整数のずれは ±30 以内、有限の重みは 10000 以内にしてください。",
    "ゼロ以外の項を1～64個選択してください。",
    "範囲内の整数 Z と N を入力してください。",
    "入力不足または除外",
    "不確かさなし",
    "利用可能な行を選択",
    "AMDC 行列を確認中…",
    "AMDC 利用不可 · 対角成分のみ",
    "AMDC 使用中 · 収録値のみ",
    "固定重み",
    "仮定",
    "点",
    "青は偶数 · 橙は奇数 · 誤差棒",
    "対角成分",
    "ホーム"
  ]
};
 const dictionary=new Map(keys.map((k,i)=>[k,translations[lang]?.[i]||k]));
 const trText=t=>dictionary.get(t)||t;
 if(translations[lang]){
   document.title=trText(keys[0]);
   const walk=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
   while(walk.nextNode()){
     const el=walk.currentNode,key=el.data.trim().replace(/\s+/g,' ');
     if(dictionary.has(key))el.data=' '+trText(key)+' ';
   }
 }
 const weighted=document.getElementById('weighted-contribution');
 if(weighted)weighted.textContent=({zh:'加权贡献（keV）',de:'Gewichteter Beitrag (keV)',fi:'Painotettu osuus (keV)',fr:'Contribution pondérée (keV)',ja:'重み付き寄与（keV）'})[lang]||'Weighted contribution (keV)';
 // The destination pages currently have English and Chinese editions.
 const edition=lang==='zh'?'zh':'en';
 const pageNames={en:['LD5 / LD9 mass-fit laboratory','Manuscript figure atlas'],zh:['LD5 / LD9 液滴质量拟合实验室','论文图集'],fi:['LD5 / LD9 -massasovitus (EN)','Julkaisun kuvat (EN)'],de:['LD5 / LD9 Massenanpassung (EN)','Abbildungen des Manuskripts (EN)'],fr:['Ajustement des masses LD5 / LD9 (EN)','Figures du manuscrit (EN)'],ja:['LD5 / LD9 質量フィット (EN)','論文の図集 (EN)']};
 const names=pageNames[lang]||pageNames.en;
 for(const [id,path,label] of [['ld-link','ld.html',names[0]],['figures-link','figures.html',names[1]]]){const link=document.getElementById(id);if(link){link.href=path+'?lang='+edition;link.textContent=label;}}
 const guide=S.chooseGuide();
 if(guide)$('guide').append(guide);
 const data=await (await fetch('../data/ame2026.json')).json();
 $('source').textContent=lang==='en'?data.source:'AME2026 · mass_1.mas26 · Huang et al., Chinese Phys. C 50, 120002/120003 (2026)';
 const masses=new Map(data.rows.map(([z,a,el,v,e,est,se])=>[z+','+(a-z),P.primitive('AME2026:'+(z*1000+a-z),v,e,!!est,!!se)]));
 for(const [key,f] of Object.entries(S.paper))$('q').add(new Option(f.label,key));
 $('q').add(new Option(trText('Custom · N'),'custom'));
 const params=new URLSearchParams(window.location?.search||'');
 const selected=params.get('filter');
 $('q').value=Object.hasOwnProperty.call(S.paper,selected)?selected:'oes_t_n';
 for(const id of ['z','n'])if(/^\d{1,3}$/.test(params.get(id))&&Number(params.get(id))<=(id==='z'?118:300))$(id).value=params.get(id);
 for(const a of document.querySelectorAll?.('nav a[lang]')||[])a.onclick=()=>{
   const u=new URL(a.href);
   for(const [k,id] of [['z','z'],['n','n'],['filter','q']])u.searchParams.set(k,$(id).value);
   a.href=u.href;
 };
 for(const [name,z,n,q] of [['Ca',20,28,'k'],['Ni',28,50,'r'],['Zr',40,59,'ro'],['Sn',50,83,'ro'],['Te',52,82,'t'],['Pb',82,126,'t'],['Po',84,126,'t'],['Rn',86,126,'t']]){
   const b=document.createElement('button');b.textContent=name+' '+n;b.onclick=()=>{$('z').value=z;$('n').value=n;$('q').value='oes_'+q+'_n';update()};
   $('examples').append(b,' ');
 }
 $('examples').append(S.examplePicker(document,(r)=>{$('z').value=r.z;$('n').value=r.n;$('q').value=r.q;update()},['calculator'],r=>Object.hasOwn(S.paper,r.q)));
 function custom(){
   const cells=new Map();
   for(const line of $('custom').value.trim().split(/\n/)){
     const a=line.trim().split(/[ ,]+/).map(Number),[z,n,w]=a;
     if(a.length!==3||![z,n].every(x=>Number.isInteger(x)&&Math.abs(x)<=30)||!Number.isFinite(w)||Math.abs(w)>1e4)throw Error(trText('Use integer offsets within ±30 and finite weights up to 10000.'));
     cells.set(z+','+n,[z,n,w+(cells.get(z+','+n)?.[2]||0)]);
   }
   const terms=[...cells.values()].filter(r=>r[2]!==0);
   if(!terms.length||terms.length>64)throw Error(trText('Choose 1–64 nonzero terms.'));
   return {terms,axis:'N',formula:'F = Σ wᵢ MEᵢ · '+trText(keys[34])};
 }
 let pending=false;
 P.setCovarianceEnabled(false);
 $('cov').checked=false;
 const get=(z,n)=>{const t=masses.get(z+','+n);return t&&(!t.est||$('est').checked)?t:null};
 function save(name,text){
   const a=document.createElement('a');a.href=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type:name.endsWith('.svg')?'image/svg+xml;charset=utf-8':'text/csv;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }
 // PDF keeps axes, data, error bars, symbols and ticks as vector objects.
 // Rasterize only the multilingual title and legend to preserve local fonts.
 function chartPDF(pts,X,Y,lim,anchor,title,legend){
   const enc=new TextEncoder(),chunks=[],offset=[0];let size=0;
   function write(v){const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);size+=b.length}
   function obj(n,body){offset[n]=size;write(n+' 0 obj\n'+body+'\nendobj\n')}
   function stream(n,attr,bytes){
     offset[n]=size;write(n+' 0 obj\n<< '+attr+' /Length '+bytes.length+' >>\nstream\n');
     write(bytes);write('\nendstream\nendobj\n');
   }
   function banner(n,s){
     const c=document.createElement('canvas');c.width=3850;c.height=125;
     const ctx=c.getContext('2d');ctx.scale(5,5);ctx.fillStyle='white';ctx.fillRect(0,0,770,25);
     ctx.fillStyle='#172e42';ctx.font='13px "DejaVu Sans", "Noto Sans CJK SC", "Noto Sans CJK JP", sans-serif';ctx.fillText(s,10,17,750);
     const bytes=Uint8Array.from(atob(c.toDataURL('image/jpeg',.98).split(',')[1]),x=>x.charCodeAt(0));
     stream(n,'/Type /XObject /Subtype /Image /Width 3850 /Height 125 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',bytes);
   }
   write('%PDF-1.4\n');
   obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
   obj(2,'<< /Type /Pages /Count 1 /Kids [3 0 R] >>');
   obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 770 290] /Resources << /Font << /F1 4 0 R >> /XObject << /Top 5 0 R /Bottom 6 0 R >> >> /Contents 7 0 R >>');
   obj(4,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
   banner(5,title);banner(6,legend);
   let draw='q 770 0 0 25 0 265 cm /Top Do Q q 770 0 0 25 0 0 cm /Bottom Do Q\n0.4 0.52 0.6 RG 88 260 m 88 56 l 88 160 m 747 160 l S\n';
   const tick=(x,y,n)=>{draw+='0 g BT /F1 12 Tf '+x+' '+y+' Td ('+n+') Tj ET\n'};
   for(const v of [-lim,0,lim])tick(80-6.7*v.toFixed(1).length,286-Y(v),v.toFixed(1));
   for(const [i,v,e] of pts){
     const x=X(i),y=290-Y(v);
     if(e!=null)draw+='0.2 0.28 0.33 RG '+x+' '+(290-Y(v-e))+' m '+x+' '+(290-Y(v+e))+' l S\n';
     draw+='q 1 0 0 1 '+x+' '+y+' cm\n';
     const circle='4 0 m 4 2.209 2.209 4 0 4 c -2.209 4 -4 2.209 -4 0 c -4 -2.209 -2.209 -4 0 -4 c 2.209 -4 4 -2.209 4 0 c ';
     draw+=i%2?'0.71 0.29 0.1 rg 0 5 m 5 -4 l -5 -4 l h f\n':'0.08 0.36 0.58 rg '+circle+'f\n';
     if(i===anchor)draw+='0.5 w 0.1 0.18 0.26 RG 2 0 0 2 0 0 cm '+circle+'S\n';
     draw+='Q\n';
     if((i-pts[0][0])%Math.max(1,Math.ceil((pts.at(-1)[0]-pts[0][0])/12))===0)tick(x-3.3*String(i).length,39,i);
   }
   stream(7,'',enc.encode(draw));
   const start=size;
   write('xref\n0 8\n0000000000 65535 f \n');
   for(const pos of offset.slice(1))write(String(pos).padStart(10,'0')+' 00000 n \n');
   write('trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
   return new Blob(chunks,{type:'application/pdf'});
 }
 async function chartPNG(svg,title,legend){
   const image=new Image(),src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
   try{
     image.src=src;await image.decode();
     const c=document.createElement('canvas');c.width=3080;c.height=1160;
     const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);
     ctx.scale(4,4);ctx.fillStyle='white';ctx.fillRect(0,0,770,25);ctx.fillRect(0,265,770,25);
     ctx.fillStyle='#172e42';ctx.font='13px "DejaVu Sans", "Noto Sans CJK SC", "Noto Sans CJK JP", sans-serif';
     ctx.fillText(title,10,17,750);ctx.fillText(legend,10,282,750);
     return await new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error('PNG')),'image/png'));
   }finally{URL.revokeObjectURL(src)}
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
     for(const a of [filter.label,t?S.formatDisplay(t.v)+(t.est?' #':''):'—',S.formatDisplay(t?.e),S.formatDisplay(t?.diagonal),S.formatDisplay(t?.bound),coverage(t)])tr.insertCell().textContent=a??'—';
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
   $('value').textContent=value?S.formatDisplay(value.v)+' keV'+(value.est?' #':''):trText('Missing or excluded input');
   $('error').textContent=bound==null?trText('Uncertainty unavailable'):S.words[6]+' = '+S.formatDisplay(diag)+' keV · σ ≤ '+S.formatDisplay(bound)+' keV · '+trText(keys[10])+' = '+S.formatDisplay(value.e)+' keV · AMDC '+coverage(value);
   $('terms').replaceChildren();
   for(const [z,n,w,t] of rows){
     const tr=$('terms').insertRow();
     for(const s of [z,n,w,t?S.formatDisplay(t.v)+(t.est?' #':''):'—',S.formatDisplay(t?.e),t?S.formatDisplay(t.v*w):'—'])tr.insertCell().textContent=s;
   }
   const k=$('row').valueAsNumber-1,shift=$('shift').valueAsNumber;
   $('effect').textContent=rows[k]&&Number.isFinite(shift)&&value?'ΔF = '+rows[k][2]*shift+' keV ('+trText(keys[35])+')':trText('Select an available row');
   const pts=[];
   for(let i=0;i<=(proton?118:300);i++){
     const z=proton?i:Z,n=proton?N:i;
     if(!masses.has(z+','+n))continue;
     const v=calc(z,n);
     if(v.value)pts.push([i,v.value.v,v.value.e,v.bound,z,n,+v.value.est,v.diag,coverage(v.value),useCov?'AMDC+independent-uncovered':'diagonal']);
   }
   const title=(f.label||key)+' · '+(proton?'N = '+N:'Z = '+Z);
   $('axis').textContent=title+' · '+pts.length+' '+trText(keys[36]);
   if(!pts.length)return;
   const min=pts[0][0],max=pts.at(-1)[0],lim=Math.max(1,...pts.map(p=>Math.abs(p[1])+(p[2]??0)));
   const X=i=>95+640*(i-min)/Math.max(1,max-min),Y=v=>130-95*v/lim;
   let svg='<svg xmlns="http://www.w3.org/2000/svg" width="770" height="290" viewBox="0 0 770 290" font-family="'+(lang==='zh'||lang==='ja'?'Noto Sans CJK SC, Noto Sans CJK JP, ':'')+'DejaVu Sans, sans-serif"  font-size="13"><text x="10" y="16">'+title+' · keV · AME2026</text><path d="M88 30V234 M88 130H747" stroke="#718291"/>';
   for(const y of [-lim,0,lim])svg+='<text x="82" text-anchor="end" y="'+(Y(y)+4)+'">'+y.toFixed(1)+'</text>';
   for(const [i,v,e] of pts){
     const a=X(i),b=Y(v);
     if(e!=null)svg+='<path stroke="#344754" d="M'+a+' '+Y(v-e)+'V'+Y(v+e)+'"/>';
     svg+='<g transform="translate('+a+' '+b+')"><title>'+i+' · '+S.formatDisplay(v)+' keV</title>'+(i%2?'<path d="M0 -5L5 4H-5Z" fill="#b64a19"/>':'<circle r="4" fill="#155c93"/>')+(i===x?'<circle r="8" fill="none" stroke="#172e42"/>':'')+'</g>';
     if((i-min)%Math.max(1,Math.ceil((max-min)/12))===0)svg+='<text text-anchor="middle" x="'+a+'" y="251">'+i+'</text>';
   }
   const legend=f.axis+' · '+trText(keys[37])+' = '+(useCov?'AMDC + ':'')+trText(keys[38])+' σ';
   svg+='<text x="10" y="278">'+legend+'</text></svg>';
   $('plot').innerHTML=svg;
   $('pdf').onclick=()=>save(key+'.pdf',chartPDF(pts,X,Y,lim,x,title+' · keV · AME2026',legend));
   $('png').onclick=async()=>{
     try{save(key+'.png',await chartPNG(svg,title+' · keV · AME2026',legend))}
     catch(e){$('exportStatus').textContent='PNG ⚠ '+e.message}
   };
   $('save').onclick=()=>save(key+'.csv','anchor,value_keV,selected_sigma_keV,bound_keV,Z,N,extrapolated,diagonal_keV,AMDC_covered_over_total,mode,filter,edition,offsets_Z_N_w_before_parity\n'+pts.map(p=>[...p,key,'AME2026',f.terms.map(t=>t.join(' ')).join('|')].join(',')).join('\n'));
   $('svg').onclick=()=>save(key+'.svg',svg);
 }
 function update(){
   for(const id of ['exportStatus','allResults','terms','value','effect','formula','error','plot','axis'])$(id).replaceChildren();
   for(const id of ['save','svg','png','pdf'])$(id).disabled=true;
   if(pending)return;
   try{draw();if($('plot').firstChild)for(const id of ['save','svg','png','pdf'])$(id).disabled=false}
   catch(e){$('error').textContent=e.message}
 }
 document.addEventListener('input',async event=>{
   if(event?.target===$('cov')){
     if($('cov').checked&&!P.covarianceReady()){
       pending=true;$('cov').disabled=true;$('status').textContent=trText('Checking AMDC matrix…');update();
       const ok=await P.ensureCovariance('../data/ame2026.json');
       pending=false;$('cov').disabled=false;
       if(!ok){$('cov').checked=false;$('status').textContent=trText('AMDC unavailable · diagonal only');P.setCovarianceEnabled(false);update();return}
     }
     P.setCovarianceEnabled($('cov').checked);
     $('status').textContent=$('cov').checked?trText('AMDC on · covered inputs only'):trText('Independent inputs');
   }
   update();
 });update();
})().catch(e=>{document.getElementById('value').textContent=e.message});
