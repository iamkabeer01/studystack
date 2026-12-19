// Join learner copy, spoken answers and three-panel illustrations by question number.
import fs from 'node:fs';
import assert from 'node:assert/strict';

export function practice(slug,count) {
  const lines = ext=>fs.readFileSync(`content/practice/${slug}.${ext}`,'utf8').trim().split(/\r?\n/);
  const copy = lines('psv');
  const scenes = lines('scenes');
  assert.equal(copy.length,count,slug);
  assert.equal(scenes.length,count,slug);
  return copy.map((line,i)=>{
    const [number,simple,interview,...rest] = line.split('|');
    const [index,layout,...pictures] = scenes[i].split(' ');
    assert.equal(number,String(i+1),slug);
    assert.equal(index,number,slug);
    assert(simple&&interview&&!rest.length,`${slug} ${number}`);
    assert(['steps','map'].includes(layout)&&pictures.length===3,scenes[i]);
    return {simple,interview,layout,pictures};
  });
}
