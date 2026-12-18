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
  const zh=host.document?.documentElement?.lang?.toLowerCase().startsWith('zh');
  function chooseGuide(){
    const doc=host.document;
    if(!doc?.createElement||!doc.createTextNode)return null;
    const details=doc.createElement('details');
    details.className='oes-guide';
    details.style.cssText='flex-basis:100%;max-width:100%;min-width:0;overflow-wrap:anywhere;line-height:1.55';
    const summary=doc.createElement('summary');
    summary.textContent='Choosing a filter / 如何选择质量滤波器';
    summary.style.cursor='pointer';details.append(summary);
    const list=doc.createElement('div');
    list.style.cssText='max-height:52vh;overflow:auto;padding:.4rem .8rem';
    const intro=doc.createElement('p');
    intro.textContent='OES = odd–even staggering / 奇偶交错.  Δ³ = three-point indicator / 三点指标.  n → x = N, y = Z.  p → x = Z, y = N.  ME = atomic mass excess / 原子质量过剩.';
    list.append(intro);
    for(const f of Object.values(paper)){
      const item=doc.createElement('details'),head=doc.createElement('summary');
      head.textContent=f.symbol+' · '+f.en+' / '+f.zh;head.style.cursor='pointer';
      item.append(head);
      for(const line of [f.formula,f.explainEN,f.explainZH]){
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
      const symbol=label+sub,explanation=zh?explainZH:explainEN;
      paper[key]={kind:'oes',axis,symbol,en,zh:zhName,explainEN,explainZH,explanation,
        label:symbol+' · '+(zh?zhName:en),
        formula:axis+' = x, '+other+' = y · '+formula+' · '+rows.length+' ME',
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
  const api={chooseGuide,paper,evaluatePaper,create,quantities,changes,dripBoundary,filters};
  host.ZGMassSurface=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
