// Compile the AI interview lessons for both the static pages and the book.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {catalog} from '../catalog.mjs';
import {illustrateAI} from './ai-diagrams.mjs';
import {practice} from './practice.mjs';

const course = catalog.find(c=>c.slug==='ai-engineering');
const folder = 'content/ai';
const applications = fs.readFileSync(`${folder}/application.txt`,'utf8').trim().split(/\r?\n/);
const rows = fs.readdirSync(folder).filter(f=>f.endsWith('.psv')).sort().flatMap(f=>
  fs.readFileSync(`${folder}/${f}`,'utf8').trim().split(/\r?\n/).map(line=>line.split('|')));
const questions = course.chapters.flatMap((c,i)=>c.items.map(q=>({...q,chapter:c.title,section:i+1})));
const answers = practice(course.slug,questions.length);
assert.equal(rows.length,questions.length);
assert.equal(applications.length,questions.length);
const figures = `public/${course.slug}/figures`;
fs.mkdirSync(figures,{recursive:true});
fs.mkdirSync('.book',{recursive:true});
const lessons = questions.map((q,i)=>{
  const row = rows[i];
  assert.equal(row.length,12,q.id);
  const [keys,headline,why,intro,a,b,c,body,extra,conclusion,checks,errors] = row;
  const [index,left,right,type] = keys.split(' ');
  const [ref,application] = applications[i].split('|');
  assert.equal(ref,index);
  const decision = `${conclusion} ${application}`;
  const number = Number(index);
  assert.equal(number,i+1);
  assert.equal(q.id,`ai-${index.padStart(3,'0')}`);
  const related = [Number(left),Number(right)];
  assert.equal(new Set([number,...related]).size,3,q.id);
  const points = [a,b,c].map(s=>{
    const pair = s.match(/^([^:]+):(.+)$/);
    assert(pair,q.id);
    return pair.slice(1);
  });
  const signals = checks.split(';');
  const mistakes = errors.split(';');
  assert.equal(signals.length,4,q.id);
  assert.equal(mistakes.length,2,q.id);
  const lesson = {...q,number,headline,why,intro,points,body,extra,decision,signals,mistakes,related};
  const {svg,...figure} = illustrateAI(lesson,type);
  assert(!svg.includes('…'),`Clipped figure ${q.id}`);
  fs.writeFileSync(`${figures}/${q.id}.svg`,svg);
  return {...lesson,figure,...answers[i]};
});
for(const q of lessons) {
  q.followups = q.related.map(number=>{
    const next = lessons[number-1];
    assert(next,q.id);
    return {id:next.id,text:next.text,hint:next.headline+'.',number};
  });
}
fs.writeFileSync(`.book/${course.slug}.json`,JSON.stringify(lessons));
console.log(`Prepared ${lessons.length} AI Engineering lessons in ${course.chapters.length} chapters.`);
