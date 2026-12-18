/* Published AME2020/AME2026 values and evaluated uncertainties, in keV.
   Raw mass/reaction tables are distinct from browser-local and model stencils. */
(function(host){
  'use strict';
  function fromData(data){
    if(!data || !data.records || data.unit!=='keV')throw new Error('Invalid AME evaluated table');
    const match=String(data.metadata?.name||data.source||'').match(/\bAME(2020|2026)\b/);
    if(!match)throw new Error('Missing or unsupported AME reaction edition metadata');
    const edition='AME'+match[1];
    if(data.schema && data.schema!=='zg-ame'+match[1]+'-reactions-v1')throw new Error('AME reaction schema and edition disagree');
    const direct=(z,n,q)=>{
      const entry=data.records[`${z},${n}`]?.values[q];
      return entry?{...entry,evaluation_edition:edition,
        source_file:data.metadata?.sources?.find(s=>s.table===data.metadata?.quantity_sources?.[q])?.filename||entry.source_file}:null;
    };
    const reverse=(z,n,q,dz,dn)=>{
      const t=direct(z+dz,n+dn,q);
      return t&&{...t,value:t.value==null?null:-t.value,derived_from:`reverse ${q} at Z=${z+dz},N=${n+dn}`};
    };
    function get(z,n,q){
      const tab=direct(z,n,q);if(tab)return tab;
      // Reversing the identical evaluated mass difference preserves its
      // uncertainty. Positron thresholds subtract fixed CODATA2018 constants;
      // shell holes and excited daughter energies are not included here.
      if(q==='qec')return reverse(z,n,'qbm',-1,1);
      if(['q2ec','qecbp','q2bp'].includes(q)){
        const t=reverse(z,n,'q2bm',-2,2);if(!t)return null;
        const c=host.ZGPhysics || (typeof require==='function'?require('./physics.js'):null);
        const electrons=q==='qecbp'?2:q==='q2bp'?4:0;
        return {...t,value:t.value==null?null:t.value-electrons*c.C.electronU*c.C.uKeV,
          derived_from:t.derived_from+(electrons?`; minus ${electrons} electron rest energies`:'')};
      }
      return null;
    }
    return {get,metadata:data.metadata,edition};
  }
  function apply(recomputed,tab){
    if(!tab || !Number.isFinite(tab.value))return null;
    // Retain mass identity terms for whole-stencil filters/provenance. They do
    // not represent the covariance of the published reaction uncertainty.
    const identities=Object.keys(recomputed?.terms||{}).map(id=>id.match(/^AME(2020|2026):/)?.[0].slice(0,-1)).filter(Boolean);
    const edition=tab.evaluation_edition||[...new Set(identities)][0];
    if(!['AME2020','AME2026'].includes(edition)||identities.some(name=>name!==edition))
      throw new Error('Evaluated reaction and mass expression editions disagree');
    const sigma=tab.uncertainty;
    if(sigma!=null && (!Number.isFinite(sigma)||sigma<0))throw new Error('Invalid evaluated uncertainty');
    const value={...(recomputed||{}),v:tab.value,e:sigma??null,
      est:!!tab.value_extrapolated,sigmaEst:!!tab.uncertainty_extrapolated,
      offset:(recomputed?.offset||0)+tab.value-(recomputed?.v||0),
      uncertainty_model:edition+' evaluated table; mass correlations retained',
      source:edition+(tab.derived_from?' evaluated mass difference':' published table'),published:true,
      table_source:tab.source_file||tab.source||null,derived_from:tab.derived_from||null,
      recomputed_value:recomputed?.v??null,recomputed_uncertainty:recomputed?.e??null};
    return value;
  }
  const api={fromData,apply};host.ZGAMEEvaluated=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
