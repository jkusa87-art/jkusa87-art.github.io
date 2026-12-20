/* Paker SDK Diagnostics 0.1.0. Local status snapshot only; no environment probing, logging or telemetry. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PakerDiagnostics=api;})(typeof globalThis==='undefined'?window:globalThis,function(){
  'use strict';
  const VERSION='0.1.0';
  const MODULES=Object.freeze(['settings','assistant','speech','connect','design','sync','automation','security']);
  const STATES=Object.freeze(['available','disabled','unavailable','error','not-integrated']);
  const PLATFORMS=Object.freeze(['windows','android','linux','macos','web']);
  const REASONS=Object.freeze(['none','unsupported-platform','missing-local-resource','permission-denied','user-disabled','not-integrated','operation-failed']);
  const fail=()=>{throw Error('Invalid diagnostic status');};
  function snapshot(platform,entries){
    if(!PLATFORMS.includes(platform)||!Array.isArray(entries)||entries.length>MODULES.length)fail();
    const seen=new Map();
    for(const e of entries){
      if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).length!==3||
        !['module','state','reason'].every(k=>Object.hasOwn(e,k))||!MODULES.includes(e.module)||seen.has(e.module)||!STATES.includes(e.state)||!REASONS.includes(e.reason))fail();
      const allowed={available:['none'],disabled:['user-disabled'],unavailable:['unsupported-platform','missing-local-resource','permission-denied'],error:['operation-failed'],'not-integrated':['not-integrated']};
      if(!allowed[e.state].includes(e.reason))fail();
      seen.set(e.module,Object.freeze({module:e.module,state:e.state,reason:e.reason}));
    }
    return Object.freeze({schemaVersion:1,sdkDiagnostics:VERSION,platform,modules:Object.freeze(MODULES.map(module=>seen.get(module)||Object.freeze({module,state:'not-integrated',reason:'not-integrated'})))});
  }
  return Object.freeze({VERSION,MODULES,STATES,PLATFORMS,REASONS,snapshot});
});
