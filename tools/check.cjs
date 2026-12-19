// Exercise the same offline bundle as the reader, without network access.
const fs = require('node:fs');
const { gunzipSync } = require('node:zlib');
const assert = require('node:assert/strict');
global.window = {};
require('../web/chess.min.js');
const page = fs.readFileSync('index.html', 'utf8');
const compressed = page.match(/<script id="data" type="text\/plain">([^<]+)<\/script>/)[1];
const archive = JSON.parse(gunzipSync(Buffer.from(compressed, 'base64')));
let moves = 0, compared = 0, proven = 0;
for (const g of archive) {
  const b = new window.Chess();
  const seen = new Set();
  function visit(i) {
    assert(!seen.has(i));
    seen.add(i);
    const n = g.nodes[i];
    for (const k of n[6]) {
      const [san, parent, ply] = g.nodes[k];
      assert.equal(parent, i);
      assert.equal(ply, n[2] + 1);
      assert.equal(b.move(san).san, san);
      moves++;
      visit(k);
      b.undo();
    }
  }
  visit(0);
  assert.equal(seen.size, g.nodes.length);
  assert.equal(g.coach.length, g.main.length - 1);
  function verify(moves) {
    for (const m of moves) {
      assert.equal(b.move(m).san, m);
      compared++;
    }
    for (const m of moves) b.undo();
  }
  for(const [p,r] of g.coach.entries()){
    const n=g.nodes[g.main[p+1]];
    assert(r.played && r.grade && r.options.length>=1 && r.options.length<=4);
    for(const [ev,pv,depth,note] of r.options){
      assert(note && depth && pv.length && ev!=null);
      verify(pv);
    }
    if(r.hard)assert(r.options[r.hard[0]]);
    if(r.trap){
      const [i,a,c]=r.trap;
      assert.notEqual(a[1][0],c[1][0]);
      for(const [,reply] of [a,c])verify([r.options[i][1][0],...reply]);
    }
    const [proof,answers]=r.proof, best=r.options[0][1][0];
    if(proof){
      proven++;
      if(proof==='only'||proof==='draw')assert.deepEqual(b.moves(),[best]);
      b.move(best);
      if(proof==='mate')assert(b.isCheckmate());
      if(proof==='draw')assert(b.isStalemate());
      if(proof==='two'){
        assert(answers.length);
        assert.deepEqual(b.moves().sort(),answers.map(pair=>pair[0]).sort());
        for(const [reply,win] of answers){
          b.move(reply);b.move(win);
          assert(b.isCheckmate());
          b.undo();b.undo();
        }
      }
      b.undo();
    }
    b.move(n[0]);
  }
  b.reset();
  const mates = new Map(g.mates.map(([id, hit, solutions])=>[id, {hit, solutions}]));
  if (g.focus) assert(g.main[g.focus] !== undefined);
  for (const id of g.main) {
    const n = g.nodes[id];
    if (id) b.move(n[0]);
    if (mates.has(id)) {
      const {hit, solutions} = mates.get(id);
      assert.equal(hit, g.nodes[n[6][0]][0].endsWith('#'));
      assert.deepEqual(b.moves().filter(m=>m.endsWith('#')).sort(), solutions.sort());
    }
  }
}
console.log(archive.length, 'partite e', moves, 'semimosse verificate, incluse le varianti.');
console.log(compared,'semimosse di confronto e',proven,'verifiche esatte.');
const lessons = JSON.parse(page.match(/<script type="application\/json" id="vgData">([^<]+)<\/script>/)[1]);
for (const lesson of lessons) {
  const b = new window.Chess();
  const play = m => assert.equal(b.move(m).san, m);
  lesson.start.split(' ').forEach(play);
  assert.equal(b.turn(), 'w');
  for (const m of Object.keys(lesson.other || {})) assert(b.moves().includes(m), m);
  lesson.line.split(' ').forEach(play);
}
console.log(lessons.length, 'lezioni Van Geet verificate.');
