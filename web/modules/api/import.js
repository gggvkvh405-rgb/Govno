'use strict';

window.byazenModules.createApiImport = function createApiImport(mw) {
  function csvRow(line,sep) {
    const cells = [''];
    let quoted = false;
    for (let i=0;i<line.length;i++) {
      const c = line[i];
      if (c === '"') {
        if (quoted && line[i+1] === '"') { cells[cells.length-1] += '"'; i++; }
        else quoted = !quoted;
      } else if (c === sep && !quoted) cells.push('');
      else cells[cells.length-1] += c;
    }
    return cells.map(v=>v.trim());
  }

  return { csvRow };
};
