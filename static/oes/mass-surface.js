/* Ground-state mass surface in keV. Static, model and browser-local sources share identical stencils. */
(function(host){
  'use strict';
  const P=host.ZGPhysics || (typeof require==='function' ? require('./physics.js') : null);
  const evaluatedAdapter=host.ZGAMEEvaluated || (typeof require==='function' ? require('./ame-evaluated.js') : null);
  // Coefficients of atomic ME(Z+dz,N+dn), in keV. Linear nucleon/electron terms cancel.
  // Three adjacent S2n values require five contiguous masses. M(N-1)
  // cancels exactly, including its uncertainty. Keep it as a continuity check.
  const curvature=[[0,-3,-.5],[0,-2,1],[0,0,-1],[0,1,.5]];
  const filters={
    D1nS1n:{kind:'gap',formula:'Sₙ(Z,N) − Sₙ(Z,N+1)',terms:[[0,-1,1],[0,0,-2],[0,1,1]]},
    D1pS1p:{kind:'gap',formula:'Sₚ(Z,N) − Sₚ(Z+1,N)',terms:[[-1,0,1],[0,0,-2],[1,0,1]]},
    D1nS2n:{kind:'slope',formula:'S₂ₙ(Z,N+1) − S₂ₙ(Z,N)',terms:[[0,-2,-1],[0,-1,1],[0,0,1],[0,1,-1]]},
    D1pS2p:{kind:'slope',formula:'S₂ₚ(Z+1,N) − S₂ₚ(Z,N)',terms:[[-2,0,-1],[-1,0,1],[0,0,1],[1,0,-1]]},
    D2pS2n:{kind:'pn',formula:'¼[S₂ₙ(Z,N) − S₂ₙ(Z−2,N)]',terms:[[0,0,-.25],[0,-2,.25],[-2,0,.25],[-2,-2,-.25]]},
    D1pS1n:{kind:'pn',formula:'Sₙ(Z,N) − Sₙ(Z−1,N)',terms:[[0,0,-1],[0,-1,1],[-1,0,1],[-1,-1,-1]]},
    D1pS2n:{kind:'pn',formula:'½[S₂ₙ(Z,N) − S₂ₙ(Z−1,N)]',terms:[[0,0,-.5],[0,-2,.5],[-1,0,.5],[-1,-2,-.5]]},
    D2pS1n:{kind:'pn',formula:'½[Sₙ(Z,N) − Sₙ(Z−2,N)]',terms:[[0,0,-.5],[0,-1,.5],[-2,0,.5],[-2,-1,-.5]]},
    Gplus:{kind:'third',formula:'δ₂ₙ(Z,N) − δ₂ₙ(Z,N+2)',terms:[[0,-2,1],[0,0,-3],[0,2,3],[0,4,-1]]},
    RN:{kind:'third',label:'R(N) · S₂ₙ local curvature',formula:'R(N) = S₂ₙ(Z,N) − ½[S₂ₙ(Z,N−1) + S₂ₙ(Z,N+1)]',terms:curvature},
    RN_OES:{kind:'third',label:'(−1)ᴺ R(N) · Odd–even staggering',formula:'(−1)ᴺ × [S₂ₙ(Z,N) − ½(S₂ₙ(Z,N−1) + S₂ₙ(Z,N+1))]',terms:curvature,neutronParity:true},
    Gsym:{kind:'fourth',formula:'½[2δ₂ₙ(Z,N) − δ₂ₙ(Z,N−2) − δ₂ₙ(Z,N+2)]',terms:[[0,-4,-.5],[0,-2,2],[0,0,-3],[0,2,2],[0,4,-.5]]},
  };
  // OES V4.3. Rows are [offset along chain, transverse offset, weight].
  // Factor the parity of the anchor out of each parity-dependent stencil.
  function merge(...pieces){
    const rows=new Map();
    for(const [terms,scale,dx=0,dy=0] of pieces)for(const [x,y,w] of terms){
      const key=[x+dx,y+dy].join(',');
      rows.set(key,[x+dx,y+dy,(rows.get(key)?.[2]||0)+scale*w]);
    }
    return [...rows.values()].filter(r=>r[2]!==0);
  }
  const r=curvature.map(([y,x,w])=>[x,y,w]);
  const d=[[-1,0,.5],[0,0,-1],[1,0,.5]];
  const cross=t=>merge([t,1],[t,-.5,0,-1],[t,-.5,0,1]);
  const avg=merge([r,.5],[r,-.5,1]);
  const choosing={
  "r": [
    "Two-neutron separation-energy residual",
    "双中子分离能残差",
    "Use R to find a local bend in S₂ₙ. Positive means the central value lies above the midpoint of its neighbours. A quadratic mass background cancels.",
    "用 R 定位双中子分离能的局部弯折。正值表示中心值高于两侧平均值。质量的二次背景相消。"
  ],
  "ro": [
    "Same-parity OES increment",
    "同奇偶性奇偶交错增量",
    "Compare the three-point indicator at x and x−2. Positive means it increased. At odd x the sign reverses relative to R. Both pairing and mean-field structure can contribute.",
    "比较 x 与 x−2 的三点指标。正值表示指标增大。x 为奇数时符号与 R 相反。配对和平均场均可产生贡献。"
  ],
  "k": [
    "Shell-gap half-difference",
    "双中子壳隙半差",
    "Use K to track how the two-neutron shell gap changes between adjacent anchors. It suppresses constant alternating contributions. Read K at x+½. A large K alone does not establish a shell closure.",
    "用 K 比较相邻锚点的双中子壳隙，抑制恒定交错项。位置为 x+½。仅凭较大的 K 不能确认闭壳。"
  ],
  "a": [
    "Parity-averaged OES increment",
    "奇偶平均交错增量",
    "Average neighbouring same-parity increments at x and x+1. This reduces the effect of a slowly varying common residual. Read the result at x+½.",
    "将 x 和 x+1 处的同奇偶性增量取平均，减弱缓慢变化的共同残差。结果位于 x+½。"
  ],
  "g": [
    "Parity-averaged OES curvature",
    "奇偶平均交错曲率",
    "Compare the averaged increments at x+½ and x+5/2. A constant increment cancels. A positive value means the later increment is larger.",
    "比较 x+½ 和 x+5/2 处的平均增量。恒定增量相消，正值表示后一个增量更大。"
  ],
  "cd": [
    "Transverse OES contrast",
    "跨链奇偶交错对比量",
    "Compare the three-point indicator with the mean on both adjacent chains at fixed x. Negative values indicate a lower central indicator. Check transverse parity before interpreting quenching.",
    "固定 x，将本链三点指标与两侧相邻链平均值比较。负值表示本链较低。讨论猝灭前应核对横向奇偶性。"
  ],
  "c": [
    "Change in transverse OES contrast",
    "跨链奇偶交错对比量的增量",
    "Compare the transverse contrast at x and x−2. Positive means the contrast became more positive, even if it remains negative. Twelve masses contribute.",
    "比较 x 与 x−2 处的跨链对比量。正值表示对比量上升，即使其本身仍为负。共有十二个质量参与。"
  ],
  "t": [
    "Cross-shell OES difference",
    "跨壳奇偶交错差",
    "Place x at a shell closure to compare the three-point indicators at x+2 and x−2. The central indicator cancels, so a small difference can coexist with a large shell gap.",
    "将 x 选在闭壳处，比较 x+2 与 x−2 的三点指标。中心项相消，因此较小的跨壳差也可与较大的壳隙并存。"
  ]
};
  if(host.document?.documentElement && host.document.getElementById?.('allResults')){
    const chosen=new URLSearchParams(host.location?.search||'').get('lang');
    if(['zh','en','fi','de','fr','ja'].includes(chosen))host.document.documentElement.lang=chosen;
  }
  const pageLanguage=(host.document?.documentElement?.lang||'en').toLowerCase().split('-')[0];
  // The legacy JYU HTML may carry localized chart labels before its lang attribute is corrected.
  const chartRoot=host.document?.querySelector?.('[data-nuclide-chart]');
  let language=pageLanguage;
  try{const t=JSON.parse(chartRoot?.dataset?.labels||'{}');if(/[\u3400-\u9fff]/.test(t.m_me||''))language='zh';else if(pageLanguage==='zh'&&t.m_me==='Mass excess')language='en';}catch{}
  const ui={
    en:'Choosing a filter|Mass excesses used|Neutron filters|Proton filters|All 16 filters|Missing input|Independent σ|Upper bound|Off|Model|AMDC covariance|Unavailable|Covered inputs only|Independent inputs|Five-mass continuity check|OES measures odd–even staggering. Δ³ is the three-point indicator. ME denotes atomic mass excess in keV.|Published reaction uncertainties stay unchanged.',
    zh:'如何选择质量滤波器|参与计算的质量过剩数|中子滤波器|质子滤波器|全部 16 个滤波器|缺少输入数据|独立输入下的 σ|误差上界|关闭|模型|AMDC 协方差|不可用|仅用于矩阵覆盖的输入|输入相互独立|五个连续质量的完整性检查|OES 表示奇偶交错，Δ³ 为三点指标。ME 表示原子质量过剩，单位为 keV。|已发表的反应不确定度保持不变。',
    de:'Filter auswählen|Verwendete Massenexzesse|Neutronenfilter|Protonenfilter|Alle 16 Filter|Eingabe fehlt|σ bei Unabhängigkeit|Obergrenze|Aus|Modell|AMDC-Kovarianz|Nicht verfügbar|Nur erfasste Eingaben|Unabhängige Eingaben|Prüfung auf fünf aufeinanderfolgende Massen|OES bezeichnet die Gerade-Ungerade-Staffelung. Δ³ ist der Dreipunktindikator. ME steht für den atomaren Massenexzess in keV.|Publizierte Reaktionsunsicherheiten bleiben unverändert.',
    fi:'Suodattimen valinta|Käytetyt massaylijäämät|Neutronisuodattimet|Protonisuodattimet|Kaikki 16 suodatinta|Lähtötieto puuttuu|σ riippumattomille arvoille|Yläraja|Pois|Malli|AMDC-kovarianssi|Ei käytettävissä|Vain matriisiin sisältyvät arvot|Riippumattomat arvot|Viiden peräkkäisen massan tarkistus|OES kuvaa parillisten ja parittomien ytimien vuorottelua. Δ³ on kolmen pisteen indikaattori. ME on atomin massaylijäämä yksikössä keV.|Julkaistut reaktioiden epävarmuudet eivät muutu.',
    fr:'Choisir un filtre|Excès de masse utilisés|Filtres neutroniques|Filtres protoniques|Les 16 filtres|Donnée manquante|σ pour entrées indépendantes|Borne supérieure|Désactivée|Modèle|Covariance AMDC|Indisponible|Données couvertes uniquement|Entrées indépendantes|Contrôle de cinq masses consécutives|OES désigne l’alternance pair-impair. Δ³ est l’indicateur à trois points. ME désigne l’excès de masse atomique en keV.|Les incertitudes publiées des réactions restent inchangées.',
    ja:'フィルターの選び方|計算に使う質量過剰の数|中性子フィルター|陽子フィルター|全16種類のフィルター|入力不足|独立とした場合のσ|上限|オフ|模型|AMDC 共分散|利用不可|行列に含まれる入力のみ|独立な入力|連続する5質量の確認|OES は奇偶効果、Δ³ は3点指標、ME は原子の質量過剰（keV）です。|公表された反応の不確かさは変わりません。'
  };
  const words=(ui[language]||ui.en).split('|');
  const translations={
    de:['Residuum der Zweineutronen-Separationsenergie|OES-Zuwachs bei gleicher Parität|Halbe Differenz der Schalenlücken|Paritätsgemittelter OES-Zuwachs|Paritätsgemittelte OES-Krümmung|OES-Kontrast zwischen Ketten|Änderung des OES-Kontrasts zwischen Ketten|OES-Differenz über den Schalenabschluss',
        'Ein positiver Wert bedeutet, dass S₂ₙ über dem Mittel der Nachbarwerte liegt.|Vergleicht Δ³ bei x und x−2 mit gleicher Parität.|Misst die halbe Änderung der Schalenlücke bei x+½.|Mittelt die Zuwächse bei x und x+1.|Vergleicht die gemittelten Zuwächse bei x+5/2 und x+½.|Vergleicht Δ³ mit dem Mittel der beiden Nachbarketten.|Zeigt, wie sich der Kontrast von x−2 bis x ändert.|Vergleicht Δ³ beiderseits des Schalenabschlusses bei x±2.'],
    fi:['Kahden neutronin erotusenergian jäännös|OES-muutos samalla pariteetilla|Kuoriaukkojen erotuksen puolikas|Pariteettikeskiarvoistettu OES-muutos|Pariteettikeskiarvoistettu OES-kaarevuus|Ketjujen välinen OES-kontrasti|Ketjujen välisen OES-kontrastin muutos|OES-ero kuorisulkeuman yli',
        'Positiivinen arvo tarkoittaa, että S₂ₙ ylittää naapurien keskiarvon.|Vertaa saman pariteetin Δ³-arvoja kohdissa x ja x−2.|Mittaa puolet kuoriaukon muutoksesta kohdassa x+½.|Laskee muutosten keskiarvon kohdissa x ja x+1.|Vertaa keskimääräisiä muutoksia kohdissa x+5/2 ja x+½.|Vertaa arvoa Δ³ naapuriketjujen keskiarvoon.|Mittaa kontrastin muutosta kohdasta x−2 kohtaan x.|Vertaa arvoja Δ³ kuorisulkeuman eri puolilla kohdissa x±2.'],
    fr:['Résidu de l’énergie de séparation de deux neutrons|Variation OES à parité identique|Demi-différence des écarts de couche|Variation OES moyennée sur les parités|Courbure OES moyennée sur les parités|Contraste OES entre chaînes|Variation du contraste OES entre chaînes|Différence OES de part et d’autre de la fermeture',
        'Une valeur positive indique que S₂ₙ dépasse la moyenne des voisins.|Compare Δ³ en x et x−2 à parité identique.|Mesure la moitié de la variation de l’écart de couche en x+½.|Calcule la moyenne des variations en x et x+1.|Compare les variations moyennes en x+5/2 et x+½.|Compare Δ³ à la moyenne des deux chaînes voisines.|Mesure la variation du contraste entre x−2 et x.|Compare Δ³ de part et d’autre de la fermeture en x±2.'],
    ja:['二中性子分離エネルギーの残差|同じ偶奇性での奇偶効果の増分|殻ギャップの差の半分|偶奇平均した奇偶効果の増分|偶奇平均した奇偶効果の曲率|隣接鎖との奇偶効果の差|隣接鎖との奇偶効果の差の変化|殻閉鎖をまたぐ奇偶効果の差',
        '正の値は S₂ₙ が両隣の平均より大きいことを示します。|同じ偶奇性をもつ x と x−2 の Δ³ を比較します。|x+½ で殻ギャップの変化の半分を示します。|x と x+1 の増分を平均します。|x+5/2 と x+½ の平均増分を比較します。|Δ³ を隣接する二つの鎖の平均と比較します。|x−2 から x までの鎖間の差の変化を示します。|殻閉鎖の両側 x±2 で Δ³ を比較します。']
  };
  function axisText(s,n){
    return s.replace(/(?<![a-zA-Z])x(?![a-zA-Z])/g,n?'N':'Z').replace(/(?<![a-zA-Z])y(?![a-zA-Z])/g,n?'Z':'N').replaceAll('ˣ',n?'ᴺ':'ᶻ');
  }
  function display(id,n){
    const t=translations[language],i=Object.keys(choosing).indexOf(id);
    return t?t.map(a=>{
      let s=a.split('|')[i];
      return n?s:s.replaceAll('S₂ₙ','S₂ₚ').replace('Zweineutronen','Zweiprotonen').replace('neutronin','protonin').replace('neutrons','protons').replace('中性子','陽子');
    }):null;
  }
  // Display only: remove binary floating-point tails within four machine epsilons.
  // Numerical calculations, raw evaluated inputs and CSV exports are unchanged.
  function formatDisplay(v){
    if(!Number.isFinite(v))return '—';
    const short=Number(v.toPrecision(14));
    return String(Math.abs(v-short)<=4*Number.EPSILON*Math.abs(v)?short:v);
  }
  function popup(values,model,physics,selected){
    const fmt=formatDisplay;
    const group=(n)=>'<h4 style="margin:.7em 0 .25em">'+words[n?2:3]+'</h4>'+Object.entries(paper).filter(([,f])=>f.axis===(n?'N':'Z')).map(([id,f])=>{
      const t=values[id],c=t&&physics.covarianceCoverage(t);
      const value=t?fmt(t.v)+(t.est?' #':'')+' ± '+fmt(t.e)+' keV':words[5];
      return '<details data-filter="'+id+'" '+(id===selected?'open':'')+' style="padding:.45em 0;border-bottom:1px solid #8899aa55"><summary style="cursor:pointer"><b>'+f.label+'</b><br><span style="font-variant-numeric:tabular-nums">'+value+'</span></summary>'+
        '<div style="line-height:1.55;white-space:normal"><p>'+f.formula+'</p>'+f.explanation+'<p>'+f.inputs+'</p>'+
        (t?words[6]+' = '+fmt(t.diagonal)+' keV<br>'+words[7]+' = '+fmt(t.bound)+' keV<br>AMDC · '+(c.active?c.covered+'/'+c.total:words[8]):'')+
        (model?.[id]?'<br>'+words[9]+' = '+fmt(model[id].v)+' keV':'')+'</div></details>';
    }).join('');
    return '<details class="oes-all"><summary>'+words[4]+' · keV</summary><div style="max-height:48vh;overflow:auto;overflow-wrap:anywhere;white-space:normal;text-align:left">'+group(true)+group(false)+'</div></details>';
  }
  function chainPanel(canvas,quantity,calculator,anchor){
    const doc=host.document;
    if(!canvas?.after||!doc?.createTextNode)return;
    const box=doc.createElement('details'),head=doc.createElement('summary');
    box.className='oes-chain';
    box.style.cssText='padding:.65rem;margin:.5rem 0;border:1px solid #8799a566;border-radius:.5rem;max-width:100%;overflow-wrap:anywhere';
    head.textContent='OES · '+words[4];head.style.cursor='pointer';box.append(head);
    const buttons=new Map();
    for(const axis of ['N','Z']){
      const title=doc.createElement('strong'),grid=doc.createElement('div');
      title.textContent=words[axis==='N'?2:3];
      grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:.3rem;margin:.4rem 0';
      for(const [key,f] of Object.entries(paper)){
        if(f.axis!==axis)continue;
        const btn=doc.createElement('button');
        btn.type='button';btn.dataset.oes=key;
        btn.style.cssText='text-align:left;white-space:normal;height:auto;padding:.45em;line-height:1.35';
        btn.textContent=f.label;btn.title=f.formula;
        btn.onclick=()=>{quantity.value=key;quantity.dispatchEvent(new Event('change',{bubbles:true}));sync()};
        buttons.set(key,btn);grid.append(btn);
      }
      box.append(title,grid);
    }
    const note=doc.createElement('p'),link=doc.createElement('a');
    note.style.whiteSpace='pre-line';note.setAttribute('aria-live','polite');
    link.textContent='OES · AME2026 · σ / CSV / SVG / PNG / PDF ↗';link.target='_blank';link.rel='noopener';
    function sync(){
      const f=paper[quantity.value];
      for(const [key,b] of buttons){
        const selected=key===quantity.value;
        b.setAttribute('aria-pressed',String(selected));b.style.outline=selected?'2px solid currentColor':'';
      }
      note.textContent=f?[f.formula,f.explanation,f.inputs].join('\n'):words[15];
      const url=new URL(calculator,doc.baseURI);
      url.searchParams.set('lang',language);
      if(f)url.searchParams.set('filter',quantity.value);
      const r=anchor();
      if(r){url.searchParams.set('z',r[0]);url.searchParams.set('n',r[1])}
      link.href=url.href;
    }
    box.append(note,link);canvas.after(box);link.onclick=sync;
    box.addEventListener('toggle',sync);quantity.addEventListener('change',sync);sync();
  }
  function chooseGuide(){
    const doc=host.document;
    if(!doc?.createElement||!doc.createTextNode)return null;
    const details=doc.createElement('details');
    details.className='oes-guide';
    details.style.cssText='flex-basis:100%;max-width:100%;min-width:0;overflow-wrap:anywhere;line-height:1.55';
    const summary=doc.createElement('summary');
    summary.textContent=words[0];
    summary.style.cursor='pointer';details.append(summary);
    const list=doc.createElement('div');
    list.style.cssText='max-height:52vh;overflow:auto;padding:.4rem .8rem';
    const intro=doc.createElement('p');
    intro.textContent=words[15];
    list.append(intro);
    for(const f of Object.values(paper)){
      const item=doc.createElement('details'),head=doc.createElement('summary');
      head.textContent=f.label;head.style.cursor='pointer';
      item.append(head);
      for(const line of [f.formula,f.explanation,f.inputs]){
        const p=doc.createElement('p');p.textContent=line;item.append(p);
      }
      list.append(item);
    }
    details.append(list);return details;
  }
  const paper={};
  for(const [axis,sub,other] of [['N','ₙ','Z'],['Z','ₚ','N']]){
    const n=axis==='N', suffix=n?'n':'p';
    function add(id,label,formula,rows,parity=true){
      const key='oes_'+id+'_'+suffix;
      const [en,zhName,explainEN,explainZH]=choosing[id].map(t=>n?t:t.replaceAll('neutron','proton').replaceAll('中子','质子').replaceAll('₂ₙ','₂ₚ'));
      const symbol=label+sub;
      const [name,meaning]=display(id,n)||(language==='zh'?[zhName,explainZH]:[en,explainEN]);
      const explanation=axisText(meaning,n);
      paper[key]={kind:'oes',axis,symbol,en,zh:zhName,explainEN,explainZH,explanation,
        label:symbol+' · '+name,
        formula:axisText(formula,n).replace(/(Rᴼᴱˢ|R|G|Ā|K|CΔ|C|T|Δ³)(?=\()/g,t=>(t==='G'?'Gᴼᴱˢ':t)+sub),
        inputs:words[1]+' · '+rows.length,
        terms:rows.map(([x,y,w])=>n?[y,x,w]:[x,y,w]),
        neutronParity:n&&parity,protonParity:!n&&parity};
    }
    add('r','R','R(x) = S₂'+sub+'(x) − [S₂'+sub+'(x−1)+S₂'+sub+'(x+1)]/2',r,false);
    add('ro','Rᴼᴱˢ','Rᴼᴱˢ(x) = (−1)ˣ R(x) = Δ³(x) − Δ³(x−2)',r);
    add('k','K','K(x+½) = R(x) + R(x+1) = [δ₂'+sub+'(x) − δ₂'+sub+'(x−1)]/2, δ₂'+sub+'(x) = S₂'+sub+'(x) − S₂'+sub+'(x+2)',merge([r,1],[r,1,1]),false);
    add('a','Ā','Ā(x+½) = [Rᴼᴱˢ(x)+Rᴼᴱˢ(x+1)]/2',avg);
    add('g','Gᴼᴱˢ','G(x) = Ā(x+5/2) − Ā(x+½)',merge([avg,1,2],[avg,-1]));
    add('cd','CΔ','CΔ(x,y) = Δ³(x,y) − [Δ³(x,y−1)+Δ³(x,y+1)]/2',cross(d));
    add('c','C','C(x,y) = CΔ(x,y) − CΔ(x−2,y)',cross(r));
    add('t','T','T(x) = Δ³(x+2) − Δ³(x−2) = Rᴼᴱˢ(x) + Rᴼᴱˢ(x+2)',merge([r,1],[r,1,2]));
  }
  for(const [old,id] of [['RN','oes_r_n'],['RN_OES','oes_ro_n']]){
    const f=paper[id];
    Object.assign(filters[old],{label:f.label+' ('+words[14]+')',formula:f.formula,explanation:f.inputs+' · '+words[14]});
  }
  Object.assign(filters,paper);
  function evaluatePaper(name,Z,N,get){
    const f=paper[name];
    if(!f)throw Error('Unknown OES observable');
    const sign=(f.neutronParity?N:f.protonParity?Z:0)%2?-1:1;
    const value=P.combine(...f.terms.map(([z,n,w])=>[w*sign,get(Z+z,N+n)]));
    if(!value)return null;
    const terms=Object.values(value.terms);
    const errors=terms.map(t=>Math.abs(t.c)*t.e);
    const known=terms.length>0&&terms.every(t=>Number.isFinite(t.e)&&t.e>=0);
    return {...value,diagonal:known?Math.hypot(...errors):null,
      bound:known?errors.reduce((a,b)=>a+b,0):null};
  }
  function create(getter, constants, beta=()=>null, evaluated=null) {
    const comb=P.combine, memo=new Map();
  function derive(Z, N, s = "ame") {
    const k = s + ":" + (Z*1000+N); if (memo.has(k)) return memo.get(k);
    const {MEn,MEH,MEa}=constants; const get = getter(s), A = Z + N, m = get(Z, N);
    const BE = comb([Z, MEH], [N, MEn], [-1, m]);
    const out = {
      A, me: m, BE, BEA: BE && A > 0 ? comb([1/A,BE]) : null,
      sn: comb([1, get(Z, N - 1)], [1, MEn], [-1, m]), s2n: comb([1, get(Z, N - 2)], [2, MEn], [-1, m]),
      sp: comb([1, get(Z - 1, N)], [1, MEH], [-1, m]), s2p: comb([1, get(Z - 2, N)], [2, MEH], [-1, m]),
      qbm: comb([1, m], [-1, get(Z + 1, N - 1)]), qec: comb([1, m], [-1, get(Z - 1, N + 1)]), qa: comb([1, m], [-1, get(Z - 2, N - 2)], [-1, MEa]),
    };
    // Neutral atomic masses: electron rest energies are required only for
    // positron-emission thresholds. Q2EC is the total atomic energy allowance,
    // not a shell-specific neutrino energy or a claim that a decay is observed.
    const electron=P.constant(P.C.electronU*P.C.uKeV);
    out.q2bm=comb([1,m],[-1,get(Z+2,N-2)]);
    out.q2ec=comb([1,m],[-1,get(Z-2,N+2)]);
    out.qecbp=comb([1,out.q2ec],[-2,electron]);
    out.q2bp=comb([1,out.q2ec],[-4,electron]);
    out.q4bm=comb([1,m],[-1,get(Z+4,N-4)]);
    out.qep=comb([1,m],[-1,get(Z-2,N+1)],[-1,MEH]);
    out.qbmn=comb([1,m],[-1,get(Z+1,N-2)],[-1,MEn]);
    // Target(d,alpha), target(p,alpha), target(n,alpha); particle masses
    // always use the experimental atomic constants, including for models.
    const MEd=constants.MEd || getter('ame')(1,1);
    out.qda=comb([1,m],[1,MEd],[-1,get(Z-1,N-1)],[-1,MEa]);
    out.qpa=comb([1,m],[1,MEH],[-1,get(Z-1,N-2)],[-1,MEa]);
    out.qna=comb([1,m],[1,MEn],[-1,get(Z-2,N-1)],[-1,MEa]);
    /* two-neutron shell gap δ2n = S2n(Z,N) − S2n(Z,N+2) */
    out.d2n = comb([1, get(Z, N - 2)], [-2, m], [1, get(Z, N + 2)]);   /* = ME(N−2) − 2·ME(N) + ME(N+2) */
    /* Mass-excess odd–even indicators; no absolute-value clamp. */
    out.d3n = P.pairingIndicator(get, Z, N, "N", 3);
    out.d3p = P.pairingIndicator(get, Z, N, "Z", 3);
    out.d5n = P.pairingIndicator(get, Z, N, "N", 5);
    out.d5p = P.pairingIndicator(get, Z, N, "Z", 5);
    out.d2p = comb([1, get(Z - 2, N)], [-2, m], [1, get(Z + 2, N)]);   /* δ2p = S2p(Z) − S2p(Z+2) */
    for(const [name,{terms,neutronParity}] of Object.entries(filters)){
      if(paper[name]){
        let cached;
        Object.defineProperty(out,name,{enumerable:true,get(){
          if(cached===undefined)cached=evaluatePaper(name,Z,N,get);
          return cached;
        }});
        continue;
      }
      if(terms===curvature&&!Number.isFinite(get(Z,N-1)?.v)){out[name]=null;continue;}
      const sign=neutronParity && N%2!==0 ? -1 : 1;
      out[name]=comb(...terms.map(([dz,dn,c])=>[sign*c,get(Z+dz,N+dn)]));
    }
    /* proton–neutron interaction δVpn (Zhang et al. 1989; Cakirli & Casten 2005) from binding energies B = Z·ME(¹H) + N·ME(n) − ME */
    const B = (z, n) => comb([z, MEH], [n, MEn], [-1, get(z, n)]);
    const ze = Z % 2 === 0, ne = N % 2 === 0;
    out.vpn = ze && ne ? comb([0.25, B(Z, N)], [-0.25, B(Z, N - 2)], [-0.25, B(Z - 2, N)], [0.25, B(Z - 2, N - 2)])
      : !ze && !ne ? comb([1, B(Z, N)], [-1, B(Z, N - 1)], [-1, B(Z - 1, N)], [1, B(Z - 1, N - 1)])
      : ze ? comb([0.5, B(Z, N)], [-0.5, B(Z, N - 1)], [-0.5, B(Z - 2, N)], [0.5, B(Z - 2, N - 1)])
      : comb([0.5, B(Z, N)], [-0.5, B(Z, N - 2)], [-0.5, B(Z - 1, N)], [0.5, B(Z - 1, N - 2)]);
    out.beta2 = beta(s,Z,N);   /* β2 × 1000 */
    /* Wigner-energy indicator: W = δVpn(N) − ½[δVpn(N+2) + δVpn(N−2)]; peaks at N = Z.
       Lazy getter: neighbours only need their δVpn, so there is no recursion chain. */
    let wig;
    Object.defineProperty(out, "wig", { get() {
      if (wig !== undefined) return wig;
      const vp = derive(Z, N + 2, s).vpn, vm = derive(Z, N - 2, s).vpn;
      return (wig = out.vpn && vp && vm ? comb([1, out.vpn], [-0.5, vp], [-0.5, vm]) : null);
    } });
    // Published AME energies carry evaluated uncertainties (mass correlations
    // included). Never replace those by quadrature of rounded marginal errors.
    // New input/model surfaces retain recalculation and its explicit diagonal
    // approximation. Stencils above use primitive masses, not reaction errors.
    if(s==='ame' && evaluated){
      for(const name of quantities){
        const tab=evaluated(Z,N,name);
        if(tab) out[name]=evaluatedAdapter.apply(out[name],tab);
      }
    }
    memo.set(k, out); return out;
  }

    return {derive, clear:()=>memo.clear()};
  }
  const quantities=['me','BE','BEA','sn','s2n','sp','s2p','qbm','qec','qa','q2bm','q2ec','qecbp','q2bp','q4bm','qep','qbmn','qda','qpa','qna','d2n','d2p','d3n','d3p','d5n','d5p','vpn','wig',...Object.keys(filters)];
  function changes(centres,active,derive,affected){
    const masses=[...active.values()].filter(x=>!x.state.source_state_index),out=[];
    // Q4beta extends to ΔZ=4; Wigner/fourth differences to ΔN=4.
    for(const r of centres){const [z,n]=r;if(!masses.some(m=>Math.abs(z-m.state.Z)<=4&&Math.abs(n-m.state.N)<=4))continue;
      const a=derive(z,n,'ame'),b=derive(z,n,'hybrid');
      for(const quantity of quantities){const value=b[quantity];if(!value||!affected(value))continue;const reference=a[quantity];out.push({r,quantity,unit:quantity==='BEA'?'keV/nucleon':'keV',before:reference,after:value,delta:reference?P.combine([1,value],[-1,reference]):null});}
    }return out;
  }
  // A finite source-table edge is not evidence of a separation-energy boundary.
  // Return the last positive sample only if its immediate neighbour brackets zero.
  function dripBoundary(samples){
    let last=null;
    for(const [index,value]of samples){
      if(Number.isInteger(index)&&Number.isFinite(value)&&value>0&&(last==null||index>last))last=index;
    }
    if(last==null)return null;
    const next=samples.find(([index])=>index===last+1);
    return next&&Number.isFinite(next[1])&&next[1]<=0?last:null;
  }
  // Manuscript recipes: live AME2026 starting configurations, not frozen paper panels.
  const manuscriptExamples=[];
  const recipe=(id,en,zh,q,z,n,zlo,zhi,nlo,nhi,axis='N')=>manuscriptExamples.push(Object.freeze({id,en,zh,q,z,n,Z:[zlo,zhi],N:[nlo,nhi],axis}));
  const regions=[
    ['ca','Ca / Ti / Cr: N=28,32,34','Ca / Ti / Cr：N=28,32,34',20,28,20,24,20,36],
    ['ni','Ni / Cu / Zn: N=40,50','Ni / Cu / Zn：N=40,50',28,40,28,30,30,52],
    ['zr','Zr / Mo / Ru: N=56,60','Zr / Mo / Ru：N=56,60',40,60,40,44,48,68],
    ['sn','Sn / Sb / Te: N=82','Sn / Sb / Te：N=82',50,82,50,52,68,92],
    ['gd','Sm / Gd / Dy: N=90','Sm / Gd / Dy：N=90',64,90,62,66,80,100],
    ['pb','Pb / Bi / Po: N=126','Pb / Bi / Po：N=126',82,126,82,84,108,136]
  ];
  for(const [id,en,zh,z,n,zlo,zhi,nlo,nhi] of regions)
    for(const [q,symbol] of [['s2n','S₂ₙ'],['d2n','δ₂ₙ'],['d3n','Δ³ₙ'],['oes_r_n','Rₙ'],['oes_ro_n','Rᴼᴱˢₙ']])
      recipe(id+'-'+q,en+' · '+symbol,zh+' · '+symbol,q,z,n,zlo,zhi,nlo,nhi);
  for(const [id,f] of Object.entries(paper))recipe('map-'+id,'AME2026 · '+f.symbol+' map','AME2026 · '+f.symbol+' 核素图',id,50,66,8,105,8,165,f.axis);
  for(const [id,en,zh,z,n] of [['ni','⁵⁶Ni','⁵⁶Ni',28,28],['sn','¹³²Sn','¹³²Sn',50,82],['pb','²⁰⁸Pb','²⁰⁸Pb',82,126]]){
    recipe(id+'-contrast','Odd-proton contrast around '+en,'奇数质子对比量：'+zh,'oes_cd_n',z+1,id==='ni'?n+1:n,z-1,z+1,n-8,n+8);
    recipe(id+'-endpoint','Cross-shell endpoint: '+en,'跨壳端点：'+zh,'oes_t_n',z,n,z-2,z+2,n-6,n+6);
  }
  recipe('ca-endpoint','Cross-shell endpoint: N=28 Ca','跨壳端点：Ca N=28','oes_t_n',20,28,18,24,22,34);
  recipe('ni50-endpoint','Cross-shell endpoint: N=50 Ni region','跨壳端点：Ni 区域 N=50','oes_t_n',30,50,28,34,44,56);
  for(const [q,symbol] of [['d3n','Δ³ₙ'],['oes_ro_n','Rᴼᴱˢₙ'],['oes_k_n','Kₙ'],['oes_a_n','Āₙ']])
    recipe('ba-'+q,'Ba recent-mass region · '+symbol,'Ba 近期质量测量区域 · '+symbol,q,56,91,56,56,84,99);
  recipe('pt-au','Pt / Au recent-mass region','Pt / Au 近期质量测量区域','oes_ro_n',79,126,78,79,118,132);
  recipe('co68','⁶⁸Co candidate · Āₚ','⁶⁸Co 候选核素 · Āₚ','oes_a_p',27,41,23,32,39,43,'Z');
  recipe('y80','⁸⁰Y candidate · CΔₚ','⁸⁰Y 候选核素 · CΔₚ','oes_cd_p',39,41,35,44,39,43,'Z');
  recipe('as68','⁶⁸As candidate · Cₙ','⁶⁸As 候选核素 · Cₙ','oes_c_n',33,35,31,35,29,42);
  recipe('parity','Parity-resolved OES increments','按奇偶性区分的交错增量','oes_ro_n',50,70,8,105,8,165);
  recipe('pn','Transverse contrast and proton–neutron differences','跨链对比量与质子–中子差分','oes_cd_n',39,41,8,105,8,165);
  Object.freeze(manuscriptExamples);
  const manuscriptTitle=language==='zh'?'论文绘图示例（AME2026）':'Manuscript examples (AME2026)';
  const exampleLabel=r=>language==='zh'?r.zh:r.en;
  function examplePicker(doc,apply,views=['chain','2d','3d'],filter=()=>true){
    const box=doc.createElement('details');box.className='oes-manuscript-examples';
    const title=doc.createElement('summary');title.textContent=manuscriptTitle;box.append(title);
    const select=doc.createElement('select');select.setAttribute('aria-label',manuscriptTitle);select.style.maxWidth='100%';
    select.add(new Option(language==='zh'?'选择示例…':'Choose example…',''));
    for(const r of manuscriptExamples.filter(filter))select.add(new Option(exampleLabel(r),r.id));
    const note=doc.createElement('p');note.setAttribute('role','status');
    note.textContent=language==='zh'?'使用 AME2026 非外推输入重新计算。近期质量示例仅展示评价值，不自动替换新测量；统计结果并非原论文图的逐点复制。':'Recalculate with non-extrapolated AME2026 inputs. Recent-mass examples show evaluated values, not automatic substitutions; statistical panels are not exact manuscript reproductions.';
    box.append(select, note);
    const labels={chain:['Chain','核素链'],'2d':['2D map','二维核素图'],'3d':['3D scatter','三维散点图'],calculator:['Calculator','计算器']};
    for(const view of views){const b=doc.createElement('button');b.type='button';b.textContent=labels[view][language==='zh'?1:0];b.disabled=true;select.addEventListener('change',()=>b.disabled=!select.value);b.onclick=async()=>{const r=manuscriptExamples.find(x=>x.id===select.value);if(!r)return;b.disabled=true;try{await apply(r,view);note.textContent=exampleLabel(r)+' · '+(language==='zh'?'已请求绘图，请核对图中有效点数及数据来源。':'Plot requested; check the visible count and source.');}catch(e){note.textContent=(language==='zh'?'未应用：':'Not applied: ')+e.message;}finally{b.disabled=!select.value;}};box.append(b,' ');}
    return box;
  }
  const api={formatDisplay,manuscriptExamples,manuscriptTitle,exampleLabel,examplePicker,chainPanel,words,popup,chooseGuide,paper,evaluatePaper,create,quantities,changes,dripBoundary,filters};
  host.ZGMassSurface=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
