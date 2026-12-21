/* PakerSoft.Intelligence — SmartWorkspace pack format 1. No storage or network access. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.PakerSmartPack=factory();
})(globalThis,function(){
  'use strict';
  const format=1;
  const maxApps=200;
  const maxBytes=32768;
  function validId(id){
    return typeof id==='string' && id.length<=100 && /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id);
  }

  // The host supplies trusted platform-specific catalogue rows and reviewed IDs.
  // Never deserialize a pack into a command or construct an installer URL from it.
  function encodePack(selectedIds,platformCatalog){
    if(!Array.isArray(platformCatalog)||!Array.isArray(selectedIds)||
       selectedIds.length<1||selectedIds.length>maxApps)throw new TypeError('Invalid pack size');
    const allowed=new Set();
    for(const row of platformCatalog){
      const id=row?.id;
      if(!validId(id)||allowed.has(id))throw new TypeError('Invalid catalogue');
      allowed.add(id);
    }
    const apps=[];
    const seen=new Set();
    for(const id of selectedIds){
      if(!validId(id)||!allowed.has(id)||seen.has(id))throw new TypeError('Invalid pack selection');
      seen.add(id);
      apps.push(id);
    }
    const result=JSON.stringify({format,apps});
    // The grammar only permits ASCII. The UTF-8 byte count equals the string length.
    if(result.length>maxBytes)throw new TypeError('Pack too large');
    return result;
  }
  return Object.freeze({format,maxApps,maxBytes,encodePack});
});
