// Print the same compiled lesson records to a navigable, self-contained book.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {catalog} from '../catalog.mjs';
import {picture} from './book-guides.mjs';

const browser = [process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find(file=>file&&fs.existsSync(file));
if(!browser) throw Error('Set CHROME_PATH to a local Chromium, Chrome or Edge executable to print the course.');
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const list = values => `<ul>${values.map(v=>`<li>${escape(v)}</li>`).join('')}</ul>`;
const guide = q => `<ol class="guidePanels">${q.points.map(([title,detail],i)=>
  `<li><h3>${escape(title)}</h3>${picture(q.pictures[i])}<p>${escape(detail)}.</p></li>`).join('')}</ol>`;
const pad = n => String(n).padStart(2,'0');
for(const course of catalog) {
  const lessons = JSON.parse(fs.readFileSync(`.book/${course.slug}.json`,'utf8'));
  const index = course.chapters.map((ch,i)=>{
    const first = lessons.find(q=>q.section===i+1);
    return `<a href="#${first.id}"><b>${pad(i+1)}</b>${escape(ch.title)}<span>${first.number}–${first.number+ch.items.length-1}</span></a>`;
  }).join('');
  const pages = lessons.map(q=>`
    <section id="${q.id}">
      <header><a href="#contents">StudyStack &nbsp; / &nbsp; ${escape(course.title)}</a><span>${pad(q.section)} &nbsp; ${escape(q.chapter)}</span></header>
      <article>
        <label>Question ${q.number} &nbsp; / &nbsp; ${q.level}</label>
        <h1>${escape(q.text)}</h1>
        <p><b>In simple terms.</b> ${escape(q.simple)}</p>
        <div class="spoken"><h2>Interview-ready answer</h2><p>${escape(q.interview)}</p></div>
        <img class="figure" alt="${escape(q.figure.alt)}" src="../public/${course.slug}/figures/${q.id}.svg"/>
        <figcaption>${escape(q.figure.alt)}</figcaption>
        <h2>How it works</h2>
        <p>${escape(q.intro)}</p>
        ${guide(q)}
        <p>${escape(q.body)}</p><p>${escape(q.extra)}</p><p>${escape(q.decision)}</p>
        <div class="bottom">
          <div><h2>What the interviewer listens for</h2><p>${escape(q.why)}</p>${list(q.signals)}
            <h2>Common mistakes</h2>${list(q.mistakes)}</div>
          <div><h2>Follow-ups the interviewer may ask</h2>
          ${q.followups.map(f=>`<p><a href="#${f.id}">Q${f.number}. ${escape(f.text)}</a><br><b>Hint:</b> ${escape(f.hint)}</p>`).join('')}</div>
        </div>
      </article>
      <footer><a href="#contents">Back to contents</a><span>Question ${q.number} of ${lessons.length}</span></footer>
    </section>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(course.title)} · StudyStack</title>
    <link href="../scripts/book.css" rel="stylesheet"></head><body>
    <section id="contents"><header>StudyStack <span>Interview prep</span></header>
      <img width="410" src="../public/${course.slug}/${course.art}" alt=""/>
      <h1>${escape(course.title)}</h1>
      <p>${lessons.length} illustrated interview questions &nbsp; / &nbsp; ${course.chapters.length} chapters &nbsp; / &nbsp; Junior to Staff</p>
      <nav>${index}</nav>
      <footer>StudyStack<span>Choose a chapter to begin</span></footer>
    </section>${pages}
    <script>
      function fitSheets(){
        const articles = Array.from(document.querySelectorAll('article'));
        for(let size=16;size>=11;size-=0.25){
          const tooTall=articles.filter(a=>a.offsetHeight>1308);
          if(!tooTall.length) break;
          for(const a of tooTall) a.style.fontSize=size+'px';
        }
      }
      window.addEventListener('load',()=>document.fonts.ready.then(fitSheets));
      window.addEventListener('beforeprint',fitSheets);
    </script></body></html>`;
  const source = path.resolve(`.book/${course.slug}.html`);
  const pdf = path.resolve(`.book/${course.pdf}`);
  fs.writeFileSync(source,html);
  fs.rmSync(pdf,{force:true});
  const profile=fs.mkdtempSync(path.resolve('.book/print-'));
  try {
    execFileSync(browser,['--headless','--disable-extensions','--disable-background-networking','--no-first-run',
      '--virtual-time-budget=4000','--no-pdf-header-footer',`--user-data-dir=${profile}`,`--print-to-pdf=${pdf}`,pathToFileURL(source).href],{timeout:120000});
    const bytes=fs.readFileSync(pdf);
    const count=bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;
    if(count!==lessons.length+1) throw Error(`Unexpected page count: ${count}`);
    fs.copyFileSync(pdf,`public/${course.pdf}`);
    if(fs.existsSync('out')) fs.copyFileSync(pdf,`out/${course.pdf}`);
    console.log(`${course.pdf} / ${count} pages / ${(bytes.length/1e6).toFixed(1)} MB`);
  } finally {
    fs.rmSync(profile,{force:true,recursive:true,maxRetries:5});
  }
}
