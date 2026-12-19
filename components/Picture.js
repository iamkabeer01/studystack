// Small, self-contained drawings. The title and sentence beside each picture carry its meaning.
const repeat = (n,draw)=>Array.from({length:n},(_,i)=><g key={i}>{draw(i)}</g>);
const dot = (x,y,r=5)=><circle cx={x} cy={y} r={r} className="tint"/>;
const packet = (x,y,w=18,h=13)=><rect x={x} y={y} width={w} height={h} rx="3" className="tint"/>;
const sheet = <g><path className="page" d="M48 9h38l14 14v49H48z"/><path d="M86 9v15h14M58 35h31M58 45h31M58 55h18"/></g>;
const tick = <path className="drawTick" d="M62 40l9 9 17-19" strokeWidth="4"/>;
const ray = <path d="M20 40h108" className="trailLine"/>;
const arrow = <path d="M119 33l9 7-9 7"/>;

function drawing(name) {
  switch(name) {
    case 'clock': return <>
      <path d="M15 33h19m-11 9h11m80 0h12m-12 9h19M68 5h12m-6 0v7"/>
      <circle className="tint" cx="74" cy="42" r="30"/>
      <path d="M74 19v3m0 40v3M51 42h3m40 0h3M74 42l-10-8"/>
      <path className="sweep" d="M74 42V24"/>{dot(74,42,3)}
    </>;
    case 'stream': return repeat(3,i=><g transform={`translate(0 ${20*(i-1)})`}>
      {ray}{arrow}<g className="pass" style={{animationDelay:`-${i*.6}s`}}>{packet(20,33)}{packet(43,33)}</g>
    </g>);
    case 'batch': return <>
      <rect className="dotted" x="69" y="9" width="62" height="62" rx="8"/>
      {repeat(3,i=><g className="pack" style={{animationDelay:`-${i*.22}s`}}>{packet(77,15+18*i)}{packet(104,15+18*i)}</g>)}
    </>;
    case 'net': return <>
      <path className="trailLine" d="M23 19L74 40l51-21M23 61L74 40l51 21M23 19v42m102-42v42"/>
      {[23,125].map(x=><g key={x}>{dot(x,19,9)}{dot(x,61,9)}</g>)}
      <g className="pulse">{dot(74,40,15)}<path d="M66 40h16m-8-8v16"/></g>
    </>;
    case 'store': return <>
      <path className="tint" d="M42 20v40a32 11 0 0 0 64 0V20"/>
      <ellipse className="page" cx="74" cy="20" rx="32" ry="11"/>
      <path d="M42 33a32 11 0 0 0 64 0M42 46a32 11 0 0 0 64 0"/>
      <path className="scan" d="M35 23h78" strokeWidth="3"/>
    </>;
    case 'servers': return repeat(3,i=><g transform={`translate(0 ${21*i})`}>
      <rect className="page" x="31" y="10" width="86" height="18" rx="4"/>
      <g className="blink" style={{animationDelay:`-${i*.5}s`}}>{dot(43,19,4)}</g>
      <path d="M86 19h6m6 0h8"/>
    </g>);
    case 'bars': return <>
      <path d="M20 68h108"/>
      {repeat(5,i=><g className="rise" style={{animationDelay:`-${i*.45}s`}}>{packet(26+i*20,56-11*i,15,12+11*i)}</g>)}
    </>;
    case 'doc': return <>{sheet}<path className="scan highlight" d="M56 32h35"/></>;
    case 'search': return <>
      {sheet}
      <g className="inspect"><circle cx="72" cy="36" r="18" className="lens"/><path d="M85 49l17 17" strokeWidth="7"/></g>
    </>;
    case 'lock': return <>
      <path className="latch" d="M57 36V25a17 17 0 0 1 34 0v11" strokeWidth="5"/>
      {packet(45,32,58,38)}<path d="M74 49v10" strokeWidth="4"/><circle cx="74" cy="47" r="4" fill="currentColor"/>
    </>;
    case 'check': return <><circle className="tint" cx="74" cy="40" r="29"/>{tick}</>;
    case 'reject': return <g className="pulse"><circle className="tint" cx="74" cy="40" r="28"/><path d="M64 30l20 20m0-20L64 50" strokeWidth="4"/></g>;
    case 'loop': return <>
      <g className="spin"><path d="M46 34a29 29 0 0 1 53-9m-1-13 1 13-13-2m16 23a29 29 0 0 1-53 9m1 13-1-13 13 2" strokeWidth="3"/></g>
      {packet(63,31,22,18)}
    </>;
    case 'route':
    case 'merge':
    case 'split': return <g transform={name==='merge'?'translate(148 0) scale(-1 1)':undefined}>
      <path d="M26 40H60Q70 40 70 30V25Q70 14 81 14h40M60 40Q70 40 70 50v5q0 11 11 11h40M60 40h61" className="trailLine"/>
      {dot(24,40,10)}
      {repeat(3,i=><g className={name==='route'?'blink':''} style={{animationDelay:`-${i*.55}s`}}>{packet(111,6+26*i,19,16)}</g>)}
      <path d="M94 9l6 5-6 5m0 16 6 5-6 5m0 16 6 5-6 5"/>
    </g>;
    case 'pieces': return <>
      <path d="M30 19h88" strokeWidth="5"/>
      <path className="trailLine" d="M74 26v14m-44 0v-7h88v7"/>
      {repeat(3,i=><g className="pop" style={{animationDelay:`-${i*.45}s`}}>
        {packet(12+44*i,45,36,23)}<path d={`M${20+44*i} 56h20`} stroke="#241f32"/>
      </g>)}
    </>;
    case 'tokens': return <>
      <text x="74" y="20">Tea, please</text>
      <path className="trailLine" d="M74 26v14m-44 0v-7h88v7"/>
      {['Tea',',',' please'].map((word,i)=><g key={word} className="pop" style={{animationDelay:`-${i*.45}s`}}>
        {packet([8,53,84][i],45,[39,25,56][i],24)}<text x={[27,65,112][i]} y="62">{word}</text>
      </g>)}
    </>;
    case 'chip': return <>
      {repeat(4,i=><path d={`M${56+i*12} 8v64M42 ${22+i*12}h64`}/>)}
      {packet(48,14,52,52)}<g className="pulse"><rect className="page" x="60" y="26" width="28" height="28" rx="4"/></g>
    </>;
    case 'model': return <>
      {repeat(3,i=>repeat(4,j=><path className="synapse" d={`M25 ${16+24*i}L74 ${10+20*j}L123 ${16+24*i}`}/>))}
      {repeat(3,i=><>{dot(25,16+24*i,7)}{dot(123,16+24*i,7)}</>)}
      {repeat(4,i=><g className="blink" style={{animationDelay:`-${i*.4}s`}}>{dot(74,10+20*i,7)}</g>)}
    </>;
    case 'query':
    case 'reply': return <>
      <path className="tint" d="M39 12h70q12 0 12 12v22q0 12-12 12H68L49 71V58H39q-12 0-12-12V24q0-12 12-12z"/>
      {name==='query'?<g className="pulse"><path d="M66 29a8 7 0 1 1 11 6q-4 2-4 5m0 6v1" strokeWidth="4"/></g>:
        repeat(3,i=><path d={`M43 ${25+i*10}h${i===2?36:62}`} className="typing" style={{animationDelay:`-${(2-i)*.42}s`}}/>)}
    </>;
    case 'queue': return <>
      <path d="M16 21h87m-87 38h87"/>{arrow}
      <g className="shift">{repeat(4,i=>packet(12+i*22,29,15,22))}</g>
    </>;
    case 'cash': return <>
      {packet(26,21,82,42)}<circle className="page" cx="67" cy="42" r="14"/>
      <text x="67" y="47">$</text><path d="M36 32h7m48 20h7"/>
      <g className="coin">{dot(108,48,16)}<text x="108" y="53">$</text></g>
    </>;
    case 'list': return repeat(3,i=><g transform={`translate(0 ${22*i})`}><path d={`M52 18h${70-i*13}`}/>
      <g className="pop" style={{animationDelay:`-${(2-i)*.5}s`}}>{packet(25,11,14,14)}</g></g>);
    case 'filter': return <>
      {repeat(5,i=><g className="drop" style={{animationDelay:`-${i*.18}s`}}>{dot(34+20*i,11,5)}</g>)}
      <path className="tint" d="M24 25h100L83 49v12H65V49z"/>{dot(74,71)}
    </>;
    case 'vectors':
    case 'angle':
    case 'distance': return <>
      <path d="M29 9v56h97M29 65l47-51m-9 1 9-1-1 9M29 65l86-34m-9-3 9 3-4 9"/>
      {name==='angle'?<path className="tint" d="M29 65l30-32a44 44 0 0 1 11 16z"/>:
        <path className="trailLine" d={name==='distance'?'M76 14l39 17':'M76 14v51m39-34v34'}/>}
      <g className="pulse">{dot(76,14,4)}{dot(115,31,4)}</g>
    </>;
    case 'minutes':
    case 'seconds':
    case 'brief': return <>
      <path className="page" d="M51 6h46L51 54h46z"/>
      <path className="tint" d="M60 49h28l-14-9zM62 14h24L74 27z"/>
      <path className="trailLine" d="M74 28v13"/>
      <text x="74" y="73">{{minutes:'43 min 12 s',seconds:'4 min 19.2 s',brief:'25.92 s'}[name]}</text>
    </>;
    case 'space': return <>
      <rect className="dotted" x="16" y="22" width="116" height="36" rx="5"/>
      {repeat(4,i=>packet(22+i*18,28,14,24))}
      <g className="blink"><path d="M104 40h16m-8-8v16"/></g>
    </>;
    case 'busy':
    case 'full':
    case 'warm':
    case 'cold':
    case 'spare': {
      const count = {busy:14,full:19,spare:6,warm:1,cold:20}[name];
      return <>{repeat(20,i=><rect x={25+i%10*10} y={10+Math.floor(i/10)*17} width="7" height="13" rx="2" strokeWidth="1.3"
        className={i<count?'tint':'page'}/>)}<text x="74" y="64">{count*5}%{name==='warm'||name==='cold'?' to DB':''}</text><path className="scan" d="M22 8h104"/></>;
    }
    case 'median':
    case 'high':
    case 'tail': {
      const pct = {median:50,high:95,tail:99}[name];
      return <><rect className="page" x="14" y="40" width="120" height="19" rx="4"/>
        <rect className="tint" x="14" y="40" width={1.2*pct} height="19" rx="4"/>
        <text x="74" y="26">{pct}%</text><path className="trailLine" d={`M18 50h${1.2*pct-8}`}/></>;
    }
    case 'voters3':
    case 'voters5': {
      const count = name==='voters3'?3:5;
      return <>
        {repeat(count,i=><circle cx={74+(i-(count-1)/2)*24} cy="28" r="9" className={i<count/2?'tint':'page'}/>)}
        <text x="74" y="62">{Math.ceil(count/2)} votes to win</text>
        <path className="trailLine" d="M25 45h98"/>
      </>;
    }
    case 'four':
    case 'fourth':
    case 'fifth': return <>
      {repeat(4,i=><g className="pop" style={{animationDelay:`-${i*.4}s`}}>{packet(23+27*i,15,20,19)}</g>)}
      <text x="74" y="61">{{four:'4 attempts',fourth:'4⁴ = 256',fifth:'4⁵ = 1,024'}[name]}</text>
    </>;
    case 'single':
    case 'few':
    case 'many': {
      const count = {single:1,few:10,many:100}[name];
      return repeat(count,i=><g className="blink" style={{animationDelay:`-${i*.08}s`}}>
        {dot(count===1?74:20+i%10*12,count===100?8+Math.floor(i/10)*7:40,count===100?2:count===10?5:14)}
      </g>);
    }
    case 'lruAB':
    case 'lruBA':
    case 'lruCA': return <>
      <text x="74" y="21">Recent → Old</text>
      {name.slice(-2).split('').map((letter,i)=><g key={letter} className={i?'pop':''}>
        {packet(31+49*i,32,37,32)}<text x={49+49*i} y="53">{letter}</text>
      </g>)}
    </>;
    default: throw Error(`Unknown lesson picture: ${name}`);
  }
}

export default function Picture({name}) {
  return <svg viewBox="0 0 148 80" aria-hidden="true" className="guidePicture" data-picture={name} stroke="currentColor"
    strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" fill="none">{drawing(name)}</svg>;
}
