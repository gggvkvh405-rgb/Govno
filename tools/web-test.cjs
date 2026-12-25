// Check the Tauri frontend without a DOM or a network connection.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../web');
const visited = new Set();
const factories = new Set();
function check(file) {
  file = path.resolve(root, file);
  assert(file.startsWith(root + path.sep), file);
  if (visited.has(file)) return;
  visited.add(file);
  const source = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.css')) {
    for (const [,url] of source.matchAll(/url\(\s*['"]?([^'")\s]+)/g)) {
      if (/^(data:|#|https?:|var\()/.test(url)) continue;
      const asset = path.resolve(path.dirname(file),url);
      if (url.endsWith('.css')) check(asset);
      else assert(fs.existsSync(asset),asset);
    }
    return;
  }
  new vm.Script(source,{filename:file});
  for (const [,name] of source.matchAll(/window\.byazenModules\.(create\w+) = function/g)) {
    assert(!factories.has(name), name);
    factories.add(name);
  }
  for (const [,name] of source.matchAll(/window\.byazenModules\.(create\w+)\(/g)) assert(factories.has(name),name);
}
const page = fs.readFileSync(path.join(root,'index.html'),'utf8');
for (const [,file] of page.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)) check(file);
check('output-worklet.js');
for (const file of fs.readdirSync(path.join(root,'modules'),{recursive:true})) {
  if(file.endsWith('.js')) assert(visited.has(path.join(root,'modules',file)),file);
}
import('../web/modules/visualizer3d/scene.mjs').then(scene => {
  assert.equal(typeof scene.createPlayer, 'function');
  console.log(visited.size,'frontend files,',factories.size,'factories and Three.js OK');
});
