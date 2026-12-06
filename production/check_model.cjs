'use strict';
// Independent hand-calculated expectations for teacher fixtures and the authored design brief.
const assert = require('node:assert/strict');
global.window = global;
require('../site/cues.js');
require('../site/lesson.js');
require('../site/mentor-lines.js');
require('../site/cast.js');

const model = LESSON;
const base = model.initial(7, 0);
function close(got, want) {
  assert.ok(Math.abs(got - want) < 1e-9, String(got) + ' ≠ ' + String(want));
}
function compare(edge, expected) {
  const result = model.metrics(base, edge);
  const keys = ['length', 'rWire', 'cWire', 'self', 'load', 'total'];
  expected.forEach((n, i) => close(result[keys[i]], n));
}
compare('e0', [4, 4, 4, 8, 4, 12]);
compare('e1', [6, 6, 6, 18, 9, 27]);
compare('e2', [6, 6, 6, 18, 7.2, 25.2]);
const material = model.change(model.change(base,'r',2),'c',0.5);
const varied = model.metrics(material);
close(varied.rWire,12); close(varied.cWire,3); close(varied.self,18); close(varied.total,36);
const noLoad = model.metrics(model.change(base,'pin',0));
close(noLoad.load,0); close(noLoad.total,18);
const stretch = model.initial(9, 0);
assert.equal(model.metrics(stretch).length,4);
close(model.metrics(stretch).total,12); close(model.metrics(model.initial(9,1)).total,40);
assert.equal(model.change(base,'term','load').loads.e1,1.5);

const start = model.initial(model.challenge.startCue,0);
assert.equal(model.challenge.test(start),false);
const solutions = [];
for(let x=6;x<=11;x++)for(let y=1;y<=4;y++) {
  const state = model.change(model.change(start,'x',x),'y',y);
  if(model.challenge.test(state))solutions.push([x,y]);
}
assert.deepEqual(solutions, [[7,1],[8,2],[9,3],[10,4]]);
let accepted=model.change(start,'x',8);
for (const [key,v] of [['edge','e0'],['r',1.25],['c',0.75],['pin',1.2],['y',3]]) {
  assert.equal(model.challenge.test(model.change(accepted,key,v)), false);
}
const pixel = (x,y)=>({x:63+34.5*x,y:347-30*y,hit:'sink1'});
const down = model.pointer(start,{phase:'down',...pixel(9,2)});
const move = model.pointer(down,{phase:'move',...pixel(8,2)});
accepted = model.pointer(move,{phase:'up',...pixel(8,2)});
assert.equal(model.challenge.test(accepted),true);
assert.equal(MENTOR.choose(accepted),'boundary');

const viewKeys=['map','strip','ledger','sweep'];
for(let i=0;i<model.cues.length;i++)for(const p of [0,0.3,0.7,1])for(const lang of ['en','zh']) {
  const state=model.initial(i,p);
  assert.ok(viewKeys.includes(state.view));
  assert.ok(model.cues[i].note[lang]);
  for(const view of viewKeys) {
    const v=model.change(state,'view',view);
    for(const lab of [false,true]) {
      const svg=model.draw(v,{lang,lab,cueIndex:i,progress:p});
      assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
      assert.match(svg,/data-hit=/);
    }
    assert.ok(MENTOR.lines[MENTOR.choose(v)][lang]);
  }
}
console.log('Buffer 02 passed: three reference edges, material and zero-load cases, 4→8 length sweep, four valid placements, pointer transfer and 832 bilingual SVG states.');

// The pencil should move with the object that produced the reading, even
// when students open another instrument or change the load during narration.
const pen = (model, extra={}) => COURSE_CAST.focus(model, {
  cueIndex:model.beat,lang:'en',progress:model.flow,...extra
});
const target = marking => marking.svg.match(/data-focus="([^"]+)"/)[1];
const stave=model.initial(3,.5), wire=model.initial(6,.5);
assert.equal(target(pen(stave,{sentenceIndex:2})),'series-resistor');
assert.equal(target(pen(stave,{sentenceIndex:3})),'shunt-capacitor');
assert.equal(target(pen(wire,{sentenceIndex:1})),'near-cap');
assert.equal(target(pen(wire,{sentenceIndex:2})),'far-cap');
assert.match(pen(wire,{sentenceIndex:4}).label,/6 × 6 \/ 2 = 18/);
const graph=model.initial(9,1);
assert.match(pen(graph,{sentenceIndex:3}).label,/8 → 32/);
assert.match(pen(graph,{sentenceIndex:4}).label,/4 → 8/);
assert.match(pen(accepted,{lab:true,dragging:true}).label,/20 \/ 20/);
const otherPlacement=model.change(model.change(accepted,'x',9),'y',3);
assert.equal(pen(otherPlacement,{lab:true}).label,pen(accepted,{lab:true}).label);
assert.notEqual(pen(otherPlacement,{lab:true}).svg,pen(accepted,{lab:true}).svg);
assert.equal(target(pen(model.change(accepted,'pin',0),{lab:true})),'budget-rates');
for (let i=0;i<model.cues.length;i++)for(const lang of ['zh','en'])for(const t of [0,.36,.93,1]){
  const state=model.initial(i,t);
  for(const view of viewKeys){
    const instrument=model.change(state,'view',view);
    for(const lab of [true,false]){
      const result=pen(instrument,{lang,lab});
      assert.match(result.svg,/pointer-events="none"/);
      assert.ok(result.label.length>0);
      assert.doesNotMatch(result.svg+result.label,/undefined|NaN|Infinity/);
    }
  }
}
console.log('Buffer 02 instructor focus passed: near/far charging path, captions, sweep terms, live budget contour and both languages.');

const demo=(m,lang='en')=>{
  const before=JSON.stringify(m);
  const result=COURSE_CAST.demonstrate(m,{lang,cueIndex:m.beat});
  assert.equal(JSON.stringify(m),before,'The scientist changed the student model');
  if(result){
    assert.ok(result.text.length>0&&result.label.length>0);
    assert.match(result.svg,/stroke-dasharray=/);
    assert.match(result.svg,/pointer-events="none"/);
    assert.doesNotMatch(result.svg+result.text,/undefined|NaN|Infinity/);
  }
  return result;
};
assert.match(demo(start).text,/delay would change from 27 to 20/);
for(const [x,y] of solutions){
  const m=model.change(model.change(accepted,'x',x),'y',y);
  const forecast=demo(m);
  assert.match(forecast.text,/both delays equal 20/);
  assert.doesNotMatch(forecast.text,new RegExp('S1′ \\('+x+', '+y+'\\)'));
}
assert.match(demo(model.initial(3,.4)).text,/R changes from 6 to 7.5 while wire C stays at 6/);
assert.match(demo(model.initial(6,.3)).text,/pin term changes from 9 to 12, while the wire still contributes 18/);
assert.match(demo(model.initial(9,1)).text,/wire self at 40.5 \(now 32\) and total delay at 49.5 \(now 40\)/);
for(const view of viewKeys)for(const edge of ['e0','e1','e2'])for(const lang of ['en','zh']){
  const m=model.change(model.change(start,'view',view),'edge',edge);
  const forecast=demo(m,lang);
  assert.equal(Boolean(forecast),view!=='map'||edge!=='e0');
}
console.log('Buffer 02 teacher previews verified in every instrument, including four equivalent passing positions and an unchanged student model.');
