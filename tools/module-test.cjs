const fs = require('node:fs');
const vm = require('node:vm');
module.exports = function load(name, ctx) {
  const path = 'web/modules/' + name + '.js';
  ctx.window = {byazenModules: {}};
  vm.runInContext(fs.readFileSync(path, 'utf8'), ctx, {filename: path});
  const [factory] = Object.values(ctx.window.byazenModules);
  return factory(ctx);
};
