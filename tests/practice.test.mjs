// Exercise the learner, interview and animation sections in the exported lessons and print source.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalog} from '../catalog.mjs';

const read = path=>fs.readFileSync(path,'utf8');
for(const {slug,chapters} of catalog) {
  test(`${slug} provides individual practice answers, a motion guide and printable explanations`,()=>{
    const questions = chapters.flatMap(c=>c.items);
    const lessons = JSON.parse(read(`.book/${slug}.json`));
    const sheets = read(`.book/${slug}.html`).split('<section id=').slice(2);
    assert.equal(sheets.length,questions.length);
    assert.equal(lessons.length,questions.length);
    for(const key of ['simple','interview']) assert.equal(new Set(lessons.map(q=>q[key])).size,questions.length);
    for(const [i,q] of lessons.entries()) {
      assert.equal(q.id,questions[i].id);
      const html = read(`out/${slug}/${q.id}.html`).split('<article>')[1].split('</article>')[0];
      const book = sheets[i];
      assert(q.simple.split(' ').length>=10&&q.interview.split(' ').length>=25,q.id);
      assert(q.simple!==q.interview&&q.interview!==q.intro,q.id);
      for(const page of [html,book]) {
        let position = -1;
        for(const part of ['In simple terms',q.simple,'Interview-ready answer',q.interview,'How it works',q.intro,'What the interviewer listens for']) {
          const found = page.indexOf(part.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",page===html?'&#x27;':"'"),position+1);
          assert(found>position,`${q.id}: ${part}`);
          position = found;
        }
      }
      assert.deepEqual([...html.matchAll(/data-picture="([^"]+)"/g)].map(m=>m[1]),q.pictures,q.id);
      assert.equal(html.match(/class="guideArrow"/g)?.length||0,q.layout==='steps'?2:0,q.id);
      assert(html.includes('aria-label="Play animation"')&&html.includes('aria-label="Enlarge diagram"'),q.id);
    }
  });
}
