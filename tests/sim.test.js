// Chạy: node tests/sim.test.js
const Sim = require('../js/sim.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'levels');
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; console.log('  FAIL:', msg); } };
const levels = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
for (const L of levels) {
  const r = Sim.run(L, L.sample).result;
  const sol = Sim.solve(L);
  console.log(L.id.padEnd(4), L.name.padEnd(20), 'mẫu:', r.status, 'sao', r.stars, '| ngắn nhất', sol && sol.actions.length, sol && sol.actions.join(' '));
  ok(r.status === 'win', L.id + ' lời giải mẫu phải thắng');
  ok(sol && sol.actions.length === L.sample.length, L.id + ' ngắn nhất phải bằng độ dài mẫu');
  ok(L.sample.length <= L.maxElves, L.id + ' mẫu vượt số yêu tinh');
  ok(L.sample.length === L.starTarget, L.id + ' starTarget = độ dài mẫu');
  ok(L.sample.every(c => L.allowedCards.includes(c)), L.id + ' thẻ mẫu phải được phép');
}
const get = id => levels.find(l => l.id === id);
// Đâm vật cản: 1-4, đi X trước -> (0,1), X -> (0,2) là cây => thẻ số 2 (index 1)
let r = Sim.run(get('1-4'), ['down', 'down']).result;
ok(r.status === 'crash' && r.cardIndex === 1, 'crash ở thẻ 2: ' + JSON.stringify(r));
// Ra khỏi lưới: 1-1 đi L
r = Sim.run(get('1-1'), ['up', 'up']).result;
ok(r.status === 'edge' && r.cardIndex === 1, 'edge ở thẻ 2: ' + JSON.stringify(r));
// Hết thẻ chưa tới đích
r = Sim.run(get('1-2'), ['right']).result;
ok(r.status === 'incomplete' && r.pos[0] === 1, 'incomplete');
const hint = Sim.solve(get('1-2'), r);
ok(hint.actions.join() === 'right,right', 'gợi ý nối tiếp từ chỗ dừng');
// Ống khói ở ô không có nhà: quà rơi, vẫn chạy tiếp và thắng
const res = Sim.run(get('2-1'), ['chimney', 'right', 'right', 'chimney']);
ok(res.events.some(e => e.type === 'drop' && e.cardIndex === 0), 'drop event');
ok(res.result.status === 'win', 'vẫn thắng sau drop');
// Đường khác lời giải mẫu vẫn đúng (2-5 đường dài 7 thẻ)
r = Sim.run(get('2-5'), ['down', 'down', 'down', 'right', 'right', 'up', 'chimney']).result;
ok(r.status === 'win' && r.stars === 2, 'đường dài vẫn thắng, 2 sao: ' + JSON.stringify(r));
// Giao thiếu 1 nhà
r = Sim.run(get('2-4'), ['right', 'right', 'chimney', 'down', 'down']).result;
ok(r.status === 'incomplete', 'thiếu quà = incomplete');
// 2-3: không nhặt kẹo -> 1 sao
r = Sim.run(get('2-3'), ['right', 'right', 'right', 'up', 'chimney']).result;
ok(r.status === 'win' && r.stars === 1, 'không nhặt kẹo: 1 sao ' + JSON.stringify(r));
// Vòng nguyệt quế (đã có trong trình dịch)
r = Sim.run(get('1-2'), ['repeat3', 'right']).result;
ok(r.status === 'win', 'repeat3');
// Vũng băng
const ice = { grid: { cols: 4, rows: 1 }, start: { col: 0, row: 0, facing: 'right' }, tiles: [{ type: 'ice', col: 1, row: 0 }], goals: { deliver: [], endAt: [2, 0] } };
r = Sim.run(ice, ['right']).result;
ok(r.status === 'win', 'băng trượt thêm 1 ô');
console.log(fail ? fail + ' lỗi' : 'Tất cả test đạt');
process.exit(fail ? 1 : 0);
