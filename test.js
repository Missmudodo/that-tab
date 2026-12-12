// Run the actual client against a minimal, in-memory DOM. No browser or models needed.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
function element(){
  return {children:[],value:'',classList:{toggle(){}},setAttribute(){},focus(){},
    append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},
    get firstChild(){return {remove:()=>this.children.shift()}}};
}
const nodes={}, document={querySelector:s=>nodes[s]??=element(),createElement:element,createTextNode:s=>s};
document.querySelector('#collection').textContent=fs.readFileSync('index.html','utf8').split('id="collection">')[1].split('</script>')[0];
const sandbox=vm.createContext({document,location:{protocol:'file:'},window:{addEventListener(){}},
  confirm:()=>true,localStorage:{setItem(){},getItem(){}},assert,URL:{revokeObjectURL(){}}});
vm.runInContext(fs.readFileSync('app.js','utf8'),sandbox);
vm.runInContext(`
const turn=q=>resolve(simple(q),q);
tabs.reverse();
assert.match(turn('Which website makes a noise when I type?'),/typewriter or a piano/);
assert.equal(current.id,'tide');
assert.match(resolve({ids:['garden'],actions:['open']},'The musical won.'),/Key Garden/);
assert.equal(current.id,'tide');
assert.match(resolve({ids:['garden','carbon'],actions:['open','note']},'Yeah, why did I save it again?'),/opening credits/);
assert.match(resolve({ids:['garden'],actions:['open']},'Find the page with airplane tickets.'),/can’t find/);
assert.equal(current.id,'garden');
const change=value=>{$('#edit').onclick();$('#editor input').value=value;$('#editor').onsubmit({preventDefault(){}})};
change('Try this tomorrow.');
assert.equal(turn('Why did I save it?'),'You wrote, “Try this tomorrow.”');
change('');
assert.match(turn('read my note'),/no saved note/);
turn('noisy keyboard');turn('the clicky one');
assert.equal(current.id,'garden');
turn('Yes');
assert.equal(current.id,'carbon');
assert.match(turn('a flight tracker'),/can’t find/);
assert.equal(current.id,'carbon');
assert.throws(()=>resolve({ids:['bad'],actions:['open']},'open'));
assert.equal(finished(4,2),false);
assert.equal(finished(4.5,2),true);
let paused=false;
audio={pause(){paused=true}};
setMode('Speaking…');
assert.ok(mic.disabled);
stopAll();assert.ok(paused);
submit('Where is the moon?');
$('#replay').onclick();
assert.match($('#log').children.at(-1).children[1],/Night Shift/);
tabs.reverse();
$('#reset').onclick();
assert.equal(noteFor(byId('garden')),'Try this under the opening credits.');
assert.equal(latest,'');
for(const t of tabs)show(t);
`,sandbox);
console.log('Client checks passed.');
