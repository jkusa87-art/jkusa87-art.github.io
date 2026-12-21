const core=require('../shared/core.js');
const apps=require('../shared/catalog.js').map(({id,capability,windows,android})=>({id,capability,windows,android}));
const capabilities=new Set([...apps.map(a=>a.capability),'video-edit','video-play','audio-edit','code','games']);
const profiles=Object.fromEntries([...capabilities].map(cap=>[cap,core.profilesFor(cap)]));
const packs=[];
for(const platform of ['windows','android']){
 for(const group of ['office','photo','archive','service','media','all']){
  const rows=core.catalogFor(platform,group);
  packs.push(JSON.parse(core.encodePack(rows.map(a=>a.id),platform)));
 }
}
process.stdout.write(JSON.stringify({format:1,apps,profiles,packs}));
