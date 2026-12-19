// Compile the independent 200-question edition without changing the authoring kit.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { illustrate } from './diagrams.mjs';
import {practice} from './practice.mjs';

const read = path => JSON.parse(fs.readFileSync(path,'utf8'));
const chapters = read('content/questions.json');
const blueprint = read('content/theses.json');
const inputs = (dir,ext='.txt') => fs.readdirSync(dir).filter(f=>f.endsWith(ext)).flatMap(f=>
  fs.readFileSync(`${dir}/${f}`,'utf8').trim().split(/\r?\n/).map(line=>line.split('|')));
const indexed = rows => {
  const entries = new Map(rows.map(row=>[parseInt(row[0]),row]));
  assert.equal(entries.size,rows.length,'Duplicate question number');
  assert.equal(rows.length,200);
  return entries;
};
const records = indexed(inputs('content'));
const notes = indexed(inputs('content/notes'));
const decisions = indexed(inputs('content/decisions','.psv'));
const signals = indexed(fs.readFileSync('content/signals.psv','utf8').trim().split(/\r?\n/).map(line=>line.split('|')));
const questions = chapters.flatMap((c,i)=>c.items.map(q=>({...q,chapter:c.title,section:i+1})));
assert.equal(questions.length,200);
const slug = 'system-design';
const answers = practice(slug,questions.length);
fs.mkdirSync(`public/${slug}/figures`, {recursive:true});
fs.mkdirSync('.book', {recursive:true});

const lessons = questions.map((q,i)=>{
  const number = i+1;
  assert.equal(q.id,`sd-${String(number).padStart(3,'0')}`);
  const [keys,headline,...data] = records.get(number);
  const [,source,...related] = keys.split(' ').map(Number);
  const [,why,extra] = notes.get(number);
  const [,decision] = decisions.get(number);
  assert.equal(data.length,5);
  const points = data.slice(0,3).map(point=>{
    const match = point.match(/^(.+?):(?!\d\d:)(.+)$/);
    assert(match,point);
    return match.slice(1);
  });
  const thesis = source ? blueprint[source]
    .replace('coordinating omission','coordinated omission')
    .replace('lambda x W','λ × W')
    .replace('each member net','each member’s net')
    .replace('followers timeline','followers’ timeline')
    .replace('giving consistency at write latency cost','adding latency to the write path') : '';
  const explanation = data[3].replace('with product before handling failures','with the product team before handling failures');
  const mistakes = data[4].split(';');
  const body = thesis ? [thesis,explanation] : explanation.split(/(?<=\.) (?=[A-Z])/);
  let intro = body.shift();
  if(!thesis&&intro.length<65&&body.length>1) intro += ' '+body.shift();
  const lesson = {...q,number,headline,points,why,extra,decision,mistakes,intro,body:body.join(' '),related,signals:signals.get(number).slice(1)};
  const {svg,...figure} = illustrate(lesson);
  assert(!svg.includes('…'),`Clipped diagram ${number}`);
  fs.writeFileSync(`public/${slug}/figures/${q.id}.svg`,svg);
  return {...lesson,figure,...answers[i]};
});
for(const q of lessons) {
  assert.equal(q.related.length,2);
  assert.equal(new Set([q.number,...q.related]).size,3);
  q.followups = q.related.map(n=>{
    const next = lessons[n-1];
    return {id:next.id,text:next.text,hint:next.headline+'.',number:n};
  });
}
fs.writeFileSync(`.book/${slug}.json`,JSON.stringify(lessons));
console.log(`Prepared ${lessons.length} lessons and figures in ${chapters.length} chapters.`);
