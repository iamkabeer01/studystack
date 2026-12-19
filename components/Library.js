// Course selection and saved questions from all courses on this device.
import Head from 'next/head';
import {useEffect,useState} from 'react';
import {catalog,courseUrl,lessonUrl} from '../catalog.mjs';
import {siteUrl} from '../paths.mjs';
import {Header,Icon,Level,useStudy,Bookmark,two} from './study';

function CourseCard({course,study}) {
  const percent = Number((100*study.done.length/course.total).toFixed(1));
  return <article className={`courseCard ${course.slug}`}>
    <div className="courseArt"><img src={siteUrl(`${course.slug}/${course.art}`)} alt="" width="520" height="272"/></div>
    <div className="courseDetails">
      <h2>{course.title}</h2>
      <div className="meta">
        <span><Icon name="file-text" size={17}/>{course.total} questions</span><i/>
        <span><Icon name="book" size={17}/>{course.sections} chapters</span><i/>
        <span><Icon name="chart-bar" size={17}/>Junior to Staff</span>
      </div>
      <p>{course.description}</p>
      <div className="courseProgress"><span>{study.done.length} of {course.total} completed</span><b>{percent}%</b></div>
      <progress aria-label={`${course.title} progress`} max={course.total} value={study.done.length}/>
      <div className="cardLinks">
        <a className="action primary" href={courseUrl(course)} aria-label={`Open ${course.title}`}>Open course <Icon name="arrow-right" size={18}/></a>
        <a download href={siteUrl(course.pdf)} aria-label={`Download ${course.title} PDF`}><Icon name="download" size={18}/>Download PDF</a>
      </div>
    </div>
  </article>;
}

function SavedCourse({course,study}) {
  const saved = catalog.find(c=>c.slug===course.slug).chapters.flatMap(c=>c.items)
    .map((q,i)=>({...q,number:i+1})).filter(q=>study.saved.includes(q.id));
  if(!saved.length) return null;
  return <section className="group">
    <h3><a href={courseUrl(course)}>{course.title} <Icon name="arrow-right" size={18}/></a></h3>
    {saved.map(q=><div className="row" key={q.id}>
      <a className="question" href={lessonUrl(course,q.id)}><small>{two(q.number)}.</small><span>{q.text}</span><Level level={q.level}/></a>
      <Bookmark q={q} study={study}/>
    </div>)}
  </section>;
}

export default function Library({courses}) {
  const [saved,setSaved] = useState(false);
  const [history,setHistory] = useState({});
  useEffect(()=>{
    function sync(){
      if(/^#sd-\d{3}$/.test(location.hash)||location.hash==='#questions'||/[?&](search|chapter|level|status|saved)=/.test(location.search)){
        location.replace(courseUrl(courses[0])+location.search+location.hash);
        return;
      }
      setSaved(location.hash==='#bookmarks');
    }
    sync();
    window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[courses]);
  const all = Object.values(history).flat();
  const title = saved?'Bookmarks':'Course library';
  return <>
    <Head><title>{`${title} · StudyStack`}</title>
      <meta name="description" content="Practice system design and AI engineering interviews with illustrated answers, worked examples and downloadable study guides."/>
    </Head>
    <Header study={{saved:all}} bookmarks={saved} onBookmarks={()=>{location.hash=saved?'':'bookmarks';}}/>
    <main className="library wrap">
      <div className="eyebrow"><Icon name="school" size={19}/>Interview prep</div>
      <h1>{title}</h1>
      {saved?<a href={siteUrl('')} className="allCourses"><Icon name="arrow-left" size={16}/>Back to courses</a>:
        <p>Choose a course to start practicing or pick up where you left off.</p>}
      <div className={saved?'savedCourses':'courseGrid'}>
        {courses.map(course=><CourseEntry key={course.slug} course={course} saved={saved} setHistory={setHistory}/>)}
        {saved&&!all.length&&<div className="empty"><Icon name="bookmark" size={32}/><h3>No bookmarks yet</h3>
          <p>Bookmark a question in either course to find it here.</p><a href={siteUrl('')} className="action">Browse courses</a></div>}
      </div>
    </main>
  </>;
}

function CourseEntry({course,saved,setHistory}) {
  const study = useStudy(course);
  useEffect(()=>{
    setHistory(old=>({...old,[course.slug]:study.saved}));
  },[course.slug,study.saved,setHistory]);
  if(!saved) return <CourseCard course={course} study={study}/>;
  return <SavedCourse course={course} study={study}/>;
}
