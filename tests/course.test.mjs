// Publication checks against the supplied course rather than the 250-row blueprint.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {LRU} from '../content/code/lru.mjs';
import {basePath} from '../paths.mjs';
import {exportPath} from './export-path.mjs';

const chapters = JSON.parse(fs.readFileSync('content/questions.json','utf8'));
const lessons = JSON.parse(fs.readFileSync('.book/system-design.json','utf8'));
const words = s => s.trim().split(/\s+/).length;

test('Every source question has a complete, correctly ordered lesson',()=>{
  assert.equal(chapters.length,15);
  assert.equal(lessons.length,200);
  assert.deepEqual(lessons.map(({text,id,level})=>({text,id,level})),chapters.flatMap(c=>c.items));
  assert.deepEqual(['junior','mid','senior','staff'].map(l=>lessons.filter(q=>q.level===l).length),[40,70,60,30]);
  for(const q of lessons) {
    const length = words([q.intro,q.body,...q.points.flat(),q.extra,q.decision].join(' '));
    assert(length>=230&&length<=280,`${q.id}: answer has ${length} words`);
    assert(words(q.why)>=20&&words(q.why)<=35,q.id);
    assert(q.signals.length===4&&q.signals.every(s=>words(s)<=14),q.id);
    assert.equal(q.mistakes.length,2);
    assert.equal(q.followups.length,2);
    for(const f of q.followups) {
      assert.equal(lessons[f.number-1].text,f.text);
      assert.notEqual(f.id,q.id);
      assert(words(f.hint)<=38);
    }
  }
});

test('The entire illustrated course is navigable from the static export',()=>{
  const home = fs.readFileSync('out/system-design.html','utf8');
  const pages = fs.readdirSync('out/system-design').filter(f=>f.endsWith('.html'));
  assert.equal(pages.length,200);
  assert.equal(new Set(lessons.map(q=>q.figure.type)).size,5);
  for(const q of lessons) {
    const path = `/system-design/${q.id}.html`;
    const figure = `/system-design/figures/${q.id}.svg`;
    const html = fs.readFileSync(`out${path}`,'utf8');
    assert(home.includes(`href="${basePath}${path}"`),q.id);
    assert(html.includes(`src="${basePath}${figure}"`),q.id);
    assert(html.includes('What the interviewer listens for')&&html.includes('Common mistakes'),q.id);
    assert(words(q.figure.alt)>=25&&words(q.figure.alt)<=50,q.id);
    const svg = fs.readFileSync(`out${figure}`,'utf8');
    assert(svg.includes('<svg ')&&!svg.includes('NaN')&&!svg.includes('…'),q.id);
    for(const [,url] of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)){
      assert(fs.existsSync(exportPath(url)),`${path} links to missing ${url}`);
    }
  }
  assert(home.includes(`href="${basePath}/the-system-design.pdf"`));
  const book = fs.readFileSync('out/the-system-design.pdf','latin1');
  assert(book.startsWith('%PDF-'));
  assert.equal(book.match(/\/Type\s*\/Page\b/g).length,201);
});

test('The published fan-out curve uses 100 independent calls at 1%, not the blueprint example',()=>{
  const percent = ((1-.99**100)*100).toFixed(1)+'%';
  assert(lessons[5].intro.includes(percent));
  assert(fs.readFileSync('out/system-design/figures/sd-006.svg','utf8').includes(`100 calls: ${percent}`));
});

test('LRU lesson: reading, overwriting and zero capacity affect eviction correctly',()=>{
  const cache = new LRU(2);
  cache.put('A',0);
  cache.put('B',1);
  assert.equal(cache.get('A'),0);
  cache.put('C',2);
  assert.equal(cache.get('B'),undefined);
  cache.put('A',3);
  cache.put('D',4);
  assert.equal(cache.get('C'),undefined);
  assert.equal(cache.get('A'),3);
  const none = new LRU(0);
  none.put('A',1);
  assert.equal(none.get('A'),undefined);
});
