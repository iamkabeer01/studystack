// Shared controls and device-local study history, namespaced per course.
import {useEffect,useRef,useState} from 'react';
import icons from '../icons.json';
import {courseUrl,directory} from '../catalog.mjs';
import {siteUrl} from '../paths.mjs';

export function Icon({name,size=20,filled=false}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" fill={filled?'currentColor':'none'}
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{__html:icons[name]}}/>;
}
export const two = value => String(value).padStart(2,'0');
export const levelName = level => ({junior:'Junior',mid:'Mid',senior:'Senior',staff:'Staff'})[level];
export function Level({level}) {
  return <span className={`level ${level}`}>{levelName(level)}</span>;
}

const empty = {saved:[],done:[],last:null};
export function useStudy(course,current) {
  const key = `study:${course.slug}`;
  const [data,setData] = useState(empty);
  const [warning,setWarning] = useState(false);
  function store(next) {
    setData(next);
    try { localStorage.setItem(key,JSON.stringify(next)); }
    catch { setWarning(true); }
  }
  useEffect(()=>{
    function load() {
      let next = empty;
      try {
        const saved = JSON.parse(localStorage.getItem(key));
        if(Array.isArray(saved?.done) && Array.isArray(saved?.saved)) next = saved;
      } catch { setWarning(true); }
      return next;
    }
    const initial = load();
    if(current) store({...initial,last:current});
    else setData(initial);
    function sync(){setData(load());}
    window.addEventListener('pageshow',sync);
    window.addEventListener('storage',sync);
    return ()=>{
      window.removeEventListener('pageshow',sync);
      window.removeEventListener('storage',sync);
    };
  },[key,current]);
  function toggle(field,id) {
    const list = data[field];
    store({...data,[field]:list.includes(id)?list.filter(x=>x!==id):[...list,id]});
  }
  return {...data,toggle,warning};
}
export function Header({course,study,bookmarks,onBookmarks}) {
  const menu = useRef(null);
  useEffect(()=>{
    function close(e) {
      if(e.key==='Escape'||!menu.current?.contains(e.target)) menu.current.open=false;
    }
    document.addEventListener('pointerdown',close);
    document.addEventListener('keydown',close);
    return ()=>{
      document.removeEventListener('pointerdown',close);
      document.removeEventListener('keydown',close);
    };
  },[]);
  function theme() {
    const next = document.documentElement.dataset.theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=next;
    try { localStorage.setItem('study-theme',next); } catch {}
  }
  const saved = <><Icon name="bookmark" size={19} filled={bookmarks}/><span>Bookmarks</span>{study.saved.length>0&&<b>{study.saved.length}</b>}</>;
  return <>
    <header className="topbar"><nav className="wrap" aria-label="StudyStack">
      <a href={siteUrl('')} className="brand"><img src={siteUrl('logo.svg')} width="32" height="32" alt=""/>StudyStack</a>
      <div className="divider"/>
      <details ref={menu} className="courses">
        <summary>Courses <Icon name="chevron-down" size={16}/></summary>
        <div className="popup"><a href={siteUrl('')}><Icon name="layout-grid"/>All courses</a>{directory.map(item=><a href={courseUrl(item)} key={item.slug}>
          <Icon name="book-2"/>{item.title}{course?.slug===item.slug&&<Icon name="check" size={17}/>}
        </a>)}</div>
      </details>
      {onBookmarks?<button className="saved" aria-pressed={bookmarks} aria-label="Bookmarks" onClick={onBookmarks}>{saved}</button>:
        <a className="saved" aria-label="Bookmarks" href={`${courseUrl(course)}?saved=1#questions`}>{saved}</a>}
      <div className="divider"/>
      <button className="theme iconButton" onClick={theme} aria-label="Switch color theme" title="Switch color theme">
        <Icon name="moon" size={21}/><Icon name="sun" size={21}/>
      </button>
    </nav></header>
    {study.warning&&<div role="status" className="wrap">Browser storage is unavailable. Progress will last only on this page.</div>}
  </>;
}

export function Bookmark({q,study}) {
  const active = study.saved.includes(q.id);
  const label = `${active?'Remove bookmark for':'Bookmark'} question ${q.number}`;
  return <button className="iconButton saveQuestion" aria-label={label} title={label} aria-pressed={active} onClick={()=>study.toggle('saved',q.id)}>
    <Icon name="bookmark" filled={active}/>
  </button>;
}

export function Completion({q,study,full=false}) {
  const active = study.done.includes(q.id);
  const label = `Mark question ${q.number} ${active?'incomplete':'complete'}`;
  return <button className={full?'completion action primary':'completion iconButton'} aria-label={label} aria-pressed={active} title={label} onClick={()=>study.toggle('done',q.id)}>
    <span>{active&&<Icon name="check" size={15}/>}</span>
    {full&&(active?'Completed':'Mark complete')}
  </button>;
}
