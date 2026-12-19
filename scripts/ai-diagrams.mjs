// Numerical examples and request paths for the AI course's illustrated answers.
import {renderDiagram} from './render-diagram.mjs';

const charts = {
  5:['Monthly requests (thousands)','Model bill ($)',600,3500,x=>5.4*x,'$0.0054 per request before retries'],
  6:['Tokens after first','Elapsed seconds',200,6,x=>.8+x/40,'0.8 seconds + tokens / 40'],
  40:['Bytes per component','Raw payload (GB)',5,550,x=>102.4*x,'100 million vectors × 1,024 dimensions'],
  81:['Requests (millions)','Gross savings ($)',10,88000,x=>8800*x,'Savings before setup: $8,800 per million requests'],
};
const sequences = {
  4:['Browser|Server|Model','01 Submit turn|12 Authorized context|21 Text delta|10 Render text|21 Terminal event|10 Final status'],
  23:['App|Model|Refund service','01 Request with allowed tools|10 Refund proposal|02 Confirmed, validated request|20 Refund reference|01 Tool result|10 Customer reply'],
  50:['Owner|Policy|Assistant|Index','01 Revoke access|12 Invalidate cached results|23 Request cleanup|21 Verify before delivery|12 Denied, withhold reply|32 Delete completed'],
  108:['Employee|Assistant|Notes|Approval service','01 Summarize meeting|12 Read permitted notes|21 Text mentions approval|10 Summarize request only|03 Check status separately|30 Approval unchanged'],
  127:['Worker A|Budget|Worker B','01 Reserve 7,000|10 Accepted, 3,000 left|21 Reserve 7,000|12 Insufficient balance|01 Settle actual 4,000|10 6,000 remaining'],
  133:['Server|Search|Reranker|Model','01 Start parallel queries|10 Keyword hits at 120 ms|10 Vector hits at 250 ms|02 Score shortlist|20 Ready at 350 ms|03 Send evidence|30 Stream answer'],
  147:['App|Gateway|Provider','01 Submit task|12 Start call 1|10 Timeout, outcome unknown|01 Repeat same task|12 Start call 2|21 Call 2 complete|10 Return answer|21 Late result from call 1'],
};
const architectures = {
  10:'Product|Translation|Deployment|task|request',
  20:'Customer|Policy service|Assistant|facts|ruling',
  30:'Files|Workers|Database|job ID|fields',
  42:'Sources|Workers|Search|event|revision',
  51:'Session|Search|Response|scope|evidence',
  52:'Connectors|Processing|Indexes|pages|chunks',
  66:'Sources|Retrieval|Support|articles|evidence',
  105:'Catalog|Workers|Reviewers|run ID|scores',
  113:'Sources|Search|Application|passages|evidence',
  117:'Session|Bank services|Customer|proposal|decision',
  130:'Health|Gateway|Operations|status|metrics',
  140:'Artifacts|Serving|Control|bundle|trace',
  150:'Connectors|Search|Assistant|index|evidence',
};

export function illustrateAI(q,type) {
  const {headline,number,points} = q;
  const alt = `${headline}. ${points[0].join(': ')}. ${points[2].join(': ')}.`;
  const spec = {headline,type,alt,kicker:`Q${q.id.slice(-3)} · ${q.chapter}`,brand:'StudyStack  /  AI Engineering',
    takeaway:q.decision.split(/(?<=[.?!]) /)[0]};
  if(type==='chart') {
    const [xLabel,yLabel,xMax,yMax,f,formula] = charts[number];
    const ticks = max=>Array.from({length:6},(_,i)=>({value:i*max/5}));
    spec.chart = {xLabel,yLabel,xMax,yMax,formula,xTicks:ticks(xMax),yTicks:ticks(yMax),
      series:[{fillUnder:true,points:Array.from({length:101},(_,i)=>[i*xMax/100,f(i*xMax/100)])}]};
  } else if(type==='sequence') {
    const [actors,events] = sequences[number];
    spec.sequence = {participants:actors.split('|'),stepHeight:64,steps:events.split('|').map(s=>({
      from:+s[0],to:+s[1],label:s.slice(3),kind:s[0]>s[1]?'return':'sync'
    }))};
  } else if(type==='architecture') {
    const names = architectures[number].split('|');
    spec.zones = points.map(([title,subtitle],i)=>({label:names[i],cards:[{title,subtitle,icon:['globe','server','db'][i],iconTone:['blue','purple','green'][i]}]}));
    spec.flows = [0,1].map(i=>({from:i,to:i+1,label:names[i+3]}));
  } else if(type==='table') {
    spec.table = {columns:['Concept','How it works'],colWeights:[1,3.4],rows:points,highlightColumn:0};
  } else if(type==='flow') {
    spec.flow = {steps:points.map(([title,subtitle],i)=>({title,subtitle,tone:['blue','amber','green'][i]}))};
  } else throw Error(`Unknown diagram type ${type}`);
  let svg = renderDiagram(spec);
  if(type==='table') svg=svg.replaceAll('font-size="15.3"','font-size="19"');
  return {svg,alt,type,height:Number(svg.match(/height="(\d+)"/)[1])};
}
