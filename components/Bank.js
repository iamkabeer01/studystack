// Searchable chapter index with shareable filters.
import Head from 'next/head';
import {useEffect,useRef,useState} from 'react';
import {lessonUrl} from '../catalog.mjs';
import {siteUrl} from '../paths.mjs';
import {Icon,Header,Bookmark,Completion,Level,levelName,two,useStudy} from './study';

const defaults = {search:'',level:'',status:'',chapter:'',saved:''};
function readFilters() {
  const params = new URLSearchParams(location.search);
  return Object.fromEntries(Object.keys(defaults).map(key=>[key,params.get(key)||'']));
}
export default function Bank({course}) {
  const study = useStudy(course);
  const [filters,setFilters] = useState(defaults);
  const [closed,setClosed] = useState([]);
  const input = useRef(null);
  const bank = useRef(null);
  const {search,level,status,chapter,saved} = filters;
  useEffect(()=>{
    function restore(){setFilters(readFilters());}
    function shortcut(e){
      if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.tagName!=='INPUT') {
        e.preventDefault();
        input.current.focus();
      }
    }
    restore();
    window.addEventListener('popstate',restore);
    document.addEventListener('keydown',shortcut);
    return ()=>{
      window.removeEventListener('popstate',restore);
      document.removeEventListener('keydown',shortcut);
    };
  },[]);
  function update(fields,scroll=false) {
    const next = {...filters,...fields};
    setFilters(next);
    setClosed([]);
    const url = new URL(location.href);
    for(const [key,value] of Object.entries(next)) {
      if(value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state,'',url);
    if(scroll) bank.current.scrollIntoView({block:'start'});
  }
  let number=0;
  const chapters = course.chapters.map((c,i)=>({...c,index:String(i+1),items:c.items.map(q=>({...q,number:++number}))}));
  const all = chapters.flatMap(c=>c.items);
  const tokens = search.toLowerCase().trim().split(/\s+/);
  const results = chapters.filter(c=>!chapter||c.index===chapter).map(c=>({...c,items:c.items.filter(q=>
    (!saved||study.saved.includes(q.id))&&(!level||level===q.level)&&
    (!status||study.done.includes(q.id)===(status==='done'))&&
    tokens.every(t=>`${q.id} ${q.text} ${c.title}`.toLowerCase().includes(t))
  )})).filter(c=>c.items.length);
  const matches = results.flatMap(c=>c.items);
  const complete = all.filter(q=>study.done.includes(q.id)).length;
  const percent = Number((complete*100/all.length).toFixed(1));
  const last = all.find(q=>q.id===study.last&&!study.done.includes(q.id));
  const start = last||all.find(q=>!study.done.includes(q.id))||all[0];
  const label = complete===all.length?'Review course':study.last||complete?'Continue learning':'Start learning';
  function random(){
    const q = matches[Math.floor(Math.random()*matches.length)];
    if(q) location.assign(lessonUrl(course,q.id));
  }
  return <>
    <Head><title>{`${course.title} · StudyStack`}</title>
      <meta name="description" content={`Practice ${all.length} ${course.title} interview questions with illustrated answers, follow-ups and a downloadable study guide.`}/>
    </Head>
    <Header course={course} study={study} bookmarks={!!saved} onBookmarks={()=>update({...defaults,saved:saved?'':'1'},true)}/>
    <main>
      <section className={`hero ${course.slug}`}><div className="wrap">
        <div className="heroCopy">
          <div className="eyebrow"><Icon name="school" size={19}/>Interview prep</div>
          <h1>{course.title}</h1>
          <div className="meta">
            <span><Icon name="file-text" size={18}/>{all.length} questions</span><i/>
            <span><Icon name="book" size={18}/>{chapters.length} chapters</span><i/>
            <span><Icon name="chart-bar" size={18}/>Junior to Staff</span>
          </div>
          <div className="actions">
            <a className="action primary" href={lessonUrl(course,start.id)}>{label}<Icon name="arrow-right" size={18}/></a>
            <a className="action" download href={siteUrl(course.pdf)}><Icon name="download" size={18}/>Download PDF</a>
          </div>
        </div>
        <img className="network" src={siteUrl(`${course.slug}/${course.art}`)} alt="" width="520" height="272"/>
      </div></section>
      <div className="wrap workspace" id="questions" ref={bank}>
        <aside className="sidebar">
          <div className="progressBox">
            <h2>Your progress <strong>{percent}%</strong></h2>
            <progress value={complete} max={all.length} aria-label="Course progress"/>
            <div>{complete} of {all.length} questions completed</div>
          </div>
          <nav className="chapters" aria-label="Chapters">
            <h2>Chapters</h2>
            {[{title:'All questions',index:'',items:all},...chapters].map(c=>
              <button key={c.index} aria-current={c.index===chapter?'true':undefined} onClick={()=>update({chapter:c.index},true)}>
                {c.index?<small>{two(c.index)}</small>:<Icon name="layout-grid" size={18}/>}
                <span>{c.title}</span><small>{c.items.length}</small>
              </button>)}
          </nav>
        </aside>
        <section className="bank">
          <div className="bankTitle">
            <h2>{saved?'Bookmarks':'Question bank'} <small aria-live="polite">{matches.length}</small></h2>
            <button disabled={!matches.length} onClick={random}><Icon name="arrows-shuffle" size={18}/>Random question</button>
          </div>
          <div className="filters">
            <label className="searchField"><Icon name="search"/>
              <input ref={input} type="search" placeholder="Search questions..." aria-label="Search questions" value={search} onChange={e=>update({search:e.target.value})}/>
              {!search&&<kbd>/</kbd>}
            </label>
            <label className="select mobileChapters"><select aria-label="Chapter" value={chapter} onChange={e=>update({chapter:e.target.value})}>
              <option value="">All chapters</option>
              {chapters.map(c=><option key={c.index} value={c.index}>{two(c.index)} · {c.title}</option>)}
            </select><Icon name="chevron-down" size={16}/></label>
            <label className="select"><Icon name="chart-bar" size={17}/><select aria-label="Difficulty" value={level} onChange={e=>update({level:e.target.value})}>
              <option value="">All levels</option>{['junior','mid','senior','staff'].map(l=><option key={l} value={l}>{levelName(l)}</option>)}
            </select><Icon name="chevron-down" size={16}/></label>
            <label className="select"><Icon name="circle-check" size={18}/><select aria-label="Completion status" value={status} onChange={e=>update({status:e.target.value})}>
              <option value="">All statuses</option><option value="todo">Incomplete</option><option value="done">Completed</option>
            </select><Icon name="chevron-down" size={16}/></label>
          </div>
          {Object.values(filters).some(Boolean)&&<button className="clear" onClick={()=>update(defaults)}><Icon name="x" size={16}/>Clear filters</button>}
          {!matches.length&&<div className="empty"><Icon name={saved?'bookmark':'search'} size={32}/>
            <h3>{saved&&!study.saved.length?'No bookmarks yet':'No matching questions'}</h3>
            <p>{saved&&!study.saved.length?'Use the bookmark beside a question to save it here.':'Try a different search or clear your filters.'}</p>
            <button className="action" onClick={()=>update(defaults)}>Show all questions</button>
          </div>}
          {results.map(c=>{
            const open = !closed.includes(c.index);
            return <section className="group" key={c.index}>
              <h3><button aria-expanded={open} onClick={()=>setClosed(open?[...closed,c.index]:closed.filter(x=>x!==c.index))}>
                <b>{two(c.index)}</b>{c.title}
                <small>{c.items.length} {c.items.length===1?'question':'questions'}</small>
                <Icon name="chevron-down" size={18}/>
              </button></h3>
              {open&&c.items.map(q=><div className="row" key={q.id} id={q.id}>
                <Completion q={q} study={study}/>
                <a href={lessonUrl(course,q.id)} className="question"><small>{two(q.number)}.</small><span>{q.text}</span><Level level={q.level}/></a>
                <Bookmark q={q} study={study}/>
              </div>)}
            </section>;
          })}
        </section>
      </div>
    </main>
  </>;
}
