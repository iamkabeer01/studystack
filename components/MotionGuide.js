// An illustrated walkthrough for sequences, or a branching map for related concepts.
import {useEffect,useState} from 'react';
import {Icon} from './study';
import Picture from './Picture';

export default function MotionGuide({q}) {
  const [playing,setPlaying] = useState(null);
  useEffect(()=>{
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = ()=>setPlaying(preference.matches?null:true);
    update();
    preference.addEventListener('change',update);
    return ()=>preference.removeEventListener('change',update);
  },[]);
  const steps = q.layout==='steps';
  const Panels = steps?'ol':'ul';
  return <section className={`motionGuide ${q.layout}${playing?' playing':playing===null?' still':''}`} aria-labelledby="guideTitle">
    <div className="guideBar">
      <h2 id="guideTitle">{q.headline}</h2>
      <button type="button" onClick={()=>setPlaying(!playing)} aria-label={playing?'Pause animation':'Play animation'}>
        {playing?<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h4v12H3zm6 0h4v12H9z"/></svg>:<Icon name="player-play" size={16}/>}
        {playing?'Pause':'Play'}
      </button>
    </div>
    <Panels className="guidePanels">
      {q.points.map(([title,detail],i)=><li key={title}>
        <h3>{steps&&<span>{i+1}. </span>}{title}</h3>
        <Picture name={q.pictures[i]}/>
        <p>{detail}.</p>
        {steps&&i<2&&<svg className="guideArrow" aria-hidden="true" viewBox="0 0 32 18">
          <path className="trailLine" d="M0 9H25"/><path d="M21 3l10 6-10 6z" fill="currentColor"/>
        </svg>}
      </li>)}
    </Panels>
  </section>;
}
