// Each record becomes a separate, directly addressable HTML lesson.
import fs from 'node:fs';
import Head from 'next/head';
import {useRef} from 'react';
import {catalog,courseInfo,courseUrl,lessonUrl} from '../../catalog.mjs';
import {siteUrl} from '../../paths.mjs';
import {Header,Icon,Level,Bookmark,Completion,two,useStudy} from '../../components/study';
import MotionGuide from '../../components/MotionGuide';

export function getStaticPaths(){
  return {paths:catalog.flatMap(c=>c.chapters.flatMap(ch=>ch.items.map(q=>({params:{course:c.slug,id:q.id}})))),fallback:false};
}
export function getStaticProps({params}){
  const course = catalog.find(c=>c.slug===params.course);
  const lessons = JSON.parse(fs.readFileSync(`.book/${course.slug}.json`,'utf8'));
  const i = lessons.findIndex(q=>q.id===params.id);
  if(params.id==='sd-134') lessons[i].code = fs.readFileSync('content/code/lru.mjs','utf8');
  return {props:{course:courseInfo(course),q:lessons[i],previous:lessons[i-1]?.id||null,next:lessons[i+1]?.id||null}};
}

export default function Lesson({course,q,previous,next}) {
  const study = useStudy(course,q.id);
  const zoom = useRef(null);
  const img = siteUrl(`${course.slug}/figures/${q.id}.svg`);
  const back = `${courseUrl(course)}#${q.id}`;
  return <>
    <Head><title>{`Q${q.number}. ${q.text} · StudyStack`}</title><meta name="description" content={q.why}/></Head>
    <Header course={course} study={study}/>
    <main className="reader">
      <nav className="trail" aria-label="Course navigation">
        <a href={back}><Icon name="arrow-left" size={17}/>{course.title}</a>
        <Icon name="chevron-right" size={14}/><a href={`${courseUrl(course)}?chapter=${q.section}#questions`}>{two(q.section)} · {q.chapter}</a>
      </nav>
      <article>
        <div className="lessonMeta"><Level level={q.level}/>Question {q.number} of {course.total}<Bookmark study={study} q={q}/></div>
        <h1>{q.text}</h1>
        <h2>In simple terms</h2>
        <p>{q.simple}</p>
        <section className="spoken">
          <h2>Interview-ready answer</h2>
          <p>{q.interview}</p>
        </section>
        <MotionGuide q={q}/>
        <h2>How it works</h2>
        <p>{q.intro}</p>
        <figure>
          <button aria-label="Enlarge diagram" onClick={()=>zoom.current.showModal()}>
            <img src={img} width="1600" height={q.figure.height} alt={q.figure.alt}/>
            <span><Icon name="zoom-in" size={18}/></span>
          </button>
          <figcaption>{q.figure.alt}</figcaption>
        </figure>
        <dialog ref={zoom} aria-label="Enlarged diagram" onClick={e=>{if(e.target===zoom.current) zoom.current.close();}}>
          <button aria-label="Close diagram" onClick={()=>zoom.current.close()}><Icon name="x"/></button>
          <div><img src={img} alt={q.figure.alt}/></div>
        </dialog>
        <p>{q.body}</p><p>{q.extra}</p><p>{q.decision}</p>
        {q.code&&<details className="example"><summary>JavaScript implementation <Icon name="chevron-down"/></summary><pre><code>{q.code}</code></pre></details>}
        {q.number===193&&<p className="source">Regulatory references: <a href="https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=11244">RBI storage direction</a>, <a href="https://www.rbi.org.in/commonperson/English/Scripts/FAQs.aspx?Id=2995">RBI FAQ</a> and the Digital Personal Data Protection Act, 2023, section 16.</p>}
        <h2>What the interviewer listens for</h2>
        <p>{q.why}</p>
        <ul className="signals">{q.signals.map(s=><li key={s}><Icon name="circle-check"/>{s}</li>)}</ul>
        <h2>Follow-ups the interviewer may ask</h2>
        {q.followups.map(f=><div className="follow" key={f.id}>
          <a href={lessonUrl(course,f.id)}>{f.text}<Icon name="arrow-right" size={18}/></a>
          <p><strong>Hint:</strong> {f.hint}</p>
        </div>)}
        <h2>Common mistakes</h2>
        <ul>{q.mistakes.map(s=><li key={s}>{s}.</li>)}</ul>
      </article>
      <nav className="lessonNav" aria-label="Questions">
        <a href={previous?lessonUrl(course,previous):back}><Icon name="arrow-left" size={17}/>{previous?'Previous':'Course'}</a>
        <Completion q={q} study={study} full/>
        <a href={next?lessonUrl(course,next):back}>{next?'Next':'Course'}<Icon name="arrow-right" size={17}/></a>
      </nav>
    </main>
  </>;
}
