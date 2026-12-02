// Gói các file levels/*.json thành js/levels-data.js để app chạy offline từ file:// (Chrome chặn fetch file cục bộ).
// Chạy lại sau khi sửa JSON:  node tools/build-levels.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'levels');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
const levels = files.map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
levels.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
const out = '/* Tự sinh từ levels/*.json bởi tools/build-levels.js — đừng sửa tay */\nwindow.LEVELS = ' + JSON.stringify(levels, null, 1) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'js', 'levels-data.js'), out);
console.log('Bundled', levels.length, 'levels:', levels.map(l => l.id).join(' '));
