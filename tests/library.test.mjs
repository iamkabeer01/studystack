// Validate both entry points and the AI course as delivered to a static host.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalog,courseUrl,lessonUrl} from '../catalog.mjs';
import {basePath} from '../paths.mjs';
import {exportPath} from './export-path.mjs';

const read = path=>fs.readFileSync(path,'utf8');
const ai = catalog.find(c=>c.slug==='ai-engineering');
const lessons = JSON.parse(read(`.book/${ai.slug}.json`));
const words = text=>text.trim().split(/\s+/).length;

test('Library cards open independent course indexes and books',()=>{
  const home = read('out/index.html');
  assert.equal(home.match(/class="courseCard /g).length,catalog.length);
  assert.deepEqual(catalog.map(c=>courseUrl(c)),[`${basePath}/system-design.html`,`${basePath}/ai-engineering.html`]);
  for(const course of catalog) {
    const index = read(exportPath(courseUrl(course)));
    assert(home.includes(`aria-label="Open ${course.title}" href="${courseUrl(course)}"`)||
      home.includes(`href="${courseUrl(course)}" aria-label="Open ${course.title}"`));
    assert(home.includes(`src="${basePath}/${course.slug}/${course.art}"`));
    assert(fs.existsSync(`out/${course.slug}/${course.art}`));
    for(const page of [home,index]) assert(page.includes(`href="${basePath}/${course.pdf}"`));
    assert(index.includes(`<h1>${course.title}</h1>`));
    assert(index.includes(`href="${basePath}/" class="brand"`));
  }
});

test('AI Engineering preserves 14 chapters, 150 prompts and their levels',()=>{
  assert.deepEqual(ai.chapters.map(c=>c.items.length),[10,11,9,12,10,14,8,7,14,10,12,14,9,10]);
  assert.equal(lessons.length,150);
  assert.deepEqual(lessons.map(({text,id,level,chapter,section})=>({text,id,level,chapter,section})),
    ai.chapters.flatMap((c,i)=>c.items.map(q=>({...q,chapter:c.title,section:i+1}))));
  assert.deepEqual(['junior','mid','senior','staff'].map(level=>lessons.filter(q=>q.level===level).length),[30,53,45,22]);
  assert.equal(new Set(lessons.map(q=>q.text)).size,150);
  assert.equal(new Set(lessons.map(q=>q.body)).size,150);
  for(const [i,q] of lessons.entries()) {
    assert.equal(q.id,`ai-${String(i+1).padStart(3,'0')}`);
    assert(!q.text.includes('free below'));
    const length = words([q.intro,q.body,...q.points.flat(),q.extra,q.decision].join(' '));
    assert(length>=230&&length<=280,`${q.id}: ${length} words`);
    assert(words(q.why)>=20&&words(q.why)<=35,q.id);
    assert(q.signals.length===4&&q.signals.every(s=>words(s)<=14),q.id);
    assert(q.mistakes.length===2&&q.mistakes.every(s=>words(s)<=28),q.id);
    assert.equal(q.followups.length,2);
    assert.equal(new Set([q.id,...q.followups.map(f=>f.id)]).size,3);
    for(const f of q.followups) {
      assert.equal(f.text,lessons[f.number-1].text);
      assert.equal(f.id,lessons[f.number-1].id);
      assert(f.hint.length>0&&words(f.hint)<=38);
    }
  }
});

test('All AI lesson pages, diagrams, navigation and the PDF are included',()=>{
  const index = read(exportPath(courseUrl(ai)));
  assert.equal(fs.readdirSync(`out/${ai.slug}`).filter(f=>f.endsWith('.html')).length,150);
  assert.equal(new Set(lessons.map(q=>q.figure.type)).size,5);
  for(const [i,q] of lessons.entries()) {
    const path = lessonUrl(ai,q.id);
    const page = read(exportPath(path));
    const fig = `/${ai.slug}/figures/${q.id}.svg`;
    const svg = read(`out${fig}`);
    assert(index.includes(`href="${path}"`),q.id);
    assert(page.includes(`href="${courseUrl(ai)}#${q.id}"`),q.id);
    assert(page.includes(`src="${basePath}${fig}"`),q.id);
    assert(page.includes('What the interviewer listens for')&&page.includes('Common mistakes'),q.id);
    assert(svg.includes('aria-label=')&&!svg.includes('NaN')&&!svg.includes('…'),q.id);
    assert(words(q.figure.alt)>=25&&words(q.figure.alt)<=50,q.id);
    for(const target of [lessons[i-1],lessons[i+1],...q.followups].filter(Boolean))
      assert(page.includes(`href="${lessonUrl(ai,target.id)}"`),q.id);
    for(const [,url] of page.matchAll(/(?:src|href)="(\/[^"]*)"/g))
      assert(fs.existsSync(exportPath(url)),`${q.id}: ${url}`);
  }
  const pdf = fs.readFileSync(`out/${ai.pdf}`,'latin1');
  assert(pdf.startsWith('%PDF-'));
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g).length,151);
});
