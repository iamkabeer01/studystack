// Map teaching examples to the five diagram types in the authoring kit.
import { renderDiagram } from './render-diagram.mjs';

const sequences = {
  8: ['Phone|US endpoint', '01 TCP SYN|10 SYN + ACK|01 TLS ClientHello|10 Server handshake|01 Encrypted request|10 First reply|01 Reused connection: next request|10 Next reply'],
  29: ['Gateway A|Redis|Gateway B', '01 GET used|10 99|21 GET used|12 99|01 SET 100, admit|21 SET 100, admit again'],
  43: ['Application|Cache|Database', '01 GET product|10 Miss|02 Read row|20 Version 7|01 SET v7 with TTL|02 Save edit v8|20 Committed|01 Delete cached product'],
  47: ['Reader|Database|Writer|Cache', '03 GET misses|01 Read product|10 v7, reader pauses|21 Commit v8|23 Invalidate key|03 Late fill stores v7'],
  53: ['Browser|HTTP server', '01 GET /catalog|10 200, ETag v7, max-age=60|01 After expiry: If-None-Match v7|10 304, reuse stored body|01 After another update: If-None-Match v7|10 200 with new body and ETag v8'],
  64: ['User|Primary|Replica', '01 Edit name|10 Saved at position 10000|02 Reload with minimum position 10000|20 Behind: applied 9980|01 Read from authority|10 Return updated name'],
  88: ['Orders|Database|Relay|Kafka', '01 Order + outbox entry|10 Commit|21 Fetch pending events|12 Event e7|23 Publish e7|32 Acknowledge|21 Mark e7 sent'],
  101: ['Writer|A|B|C|Reader', '01 v2, then stall|41 Read A|14 v2|42 Read B|24 v1: select v2|42 Later read B|24 v1|43 Later read C|34 v1: select v1'],
  111: ['A|Coordinator|B|Store', '01 Acquire lease|10 Grant 41, A pauses|21 Acquire after expiry|12 Grant 42|23 Write with 42|03 Delayed write with 41|30 Reject obsolete token'],
  113: ['Inventory|Coordinator|Billing', '10 Prepare|12 Prepare|01 Yes, locked|21 Yes, locked|10 Commit after durable decision|01 Acknowledge|12 Recover and resend commit|21 Acknowledge'],
  135: ['Gate A|Inventory|Gate B', '01 Claim free spot 18|21 Claim free spot 18|10 One row changed: ticket issued|12 Zero rows changed: unavailable'],
  142: ['Buyer|Inventory|Provider', '01 Request F12|10 Hold H1 until 12:05|02 Authorize for H1|21 Confirm payment|10 If H1 is active: issue ticket'],
  145: ['Owner|Link service|Store|Visitor', '01 POST /links|12 Insert unique code|21 Created|10 201, /k7T2pQ|31 GET /k7T2pQ|12 Resolve code|21 Destination, expiry|13 302, Location: destination'],
  147: ['Sender|Gateway|Inbox|Phone', '01 Send message m7|12 Persist message + intent|21 Stored at sequence 42|10 Sent|31 Reconnect after 41|12 Read after 41|23 Deliver m7|31 Acknowledge 42|10 Delivered'],
  160: ['Checkout|Payments|PSP|Resolver', '01 Submit intent P|12 Charge P, reply lost|10 Pending: outcome unknown|32 Query P|23 Captured|31 Confirm P once|21 Late callback: same capture|10 Paid'],
  171: ['Payer app|PSP bank|NPCI|Payer bank|Payee bank', '01 Authorized instruction|12 Submit reference|23 Request debit|32 Debit confirmed|24 Request credit|42 Credit confirmed|21 Confirmed result|10 Show success'],
  175: ['Payer|PSP|Network|Banks', '01 Report missing credit|10 Pending, retain reference|12 Status inquiry|23 Check original transfer|32 Credit or reversal evidence|21 Verified result|10 Notify final outcome'],
};

const architectures = {
  28: 'Client network|API boundary|Business logic|traffic|identity',
  41: 'Routing|Zone pair|Application|flows|requests',
  42: 'Device|Distribution|Origin|HTTP|miss',
  51: 'Local PoP|Regional PoP|Source|miss|fetch',
  81: 'Submission|Queue|Execution|enqueue|claim',
  84: 'Write|Broker|Consumers|key|offset',
  89: 'Source|Capture|Projections|log|events',
  129: 'Authoring|Delivery|Fleet|version|canary',
  149: 'Write|Materialize|Assemble|post ID|candidates',
  150: 'Producers|Orchestration|Channels|event|jobs',
  151: 'Location|Spatial lookup|Dispatch|updates|shortlist',
  155: 'Ingest|Transcoding|Distribution|source|segments',
  156: 'Ingestion|Time series|Analytics|samples|blocks',
  166: 'Management|Transport|Local SDK|snapshot|rules',
  169: 'Agents|Stream|Storage|batches|records',
  172: 'Edge|Waiting room|Booking|ticket|permit',
  179: 'Feed|Edge network|Devices|segments|media',
  180: 'Admission|Inventory|Checkout|permit|hold ID'
};
const comparisons = new Set([1,2,3,5,10,13,15,16,19,21,22,23,26,30,32,33,37,44,45,46,49,50,56,58,59,61,62,67,69,70,71,76,78,79,82,83,91,94,95,96,97,98,99,104,105,106,108,112,116,117,119,120,124,125,127,128,130,136,139,141,143,146,157,159,167,168,181,183,185,186,187,190,191,193,200]);
const charts = {
  4: ['Requests per second', 'In flight', 5000, 750, x => x * 0.15, 'L = λ × 0.15 s'],
  6: ['Independent servers', 'Slow pages (%)', 100, 70, x => 100*(1-0.99**x), '100 × (1 − 0.99ⁿ)'],
  7: ['Utilization (%)', 'Mean time (ms)', 95, 200, x => 10/(1-x/100), '10 ms / (1 − utilization)'],
  9: ['Seconds at 2,000 arrivals/s', 'Waiting orders', 30, 24000, x => x*800, 'Backlog = 800 × seconds'],
  12: ['Peak / average multiplier', 'Requests/s', 5, 60000, x => x*1e9/86400, '1 billion requests / 86,400 s × multiplier'],
  14: ['Years', 'Originals (PB)', 5, 60, x => x*10.95, '3 MB per photo × 10 million per day'],
  17: ['Active servers', 'Safe rate (requests/s)', 50, 70000, x => x*1400, '2,000 × 70% × servers'],
  18: ['Years', 'Post data (TB)', 5, 75, x => x*14.6, '40 million posts/day × 1 KB'],
  20: ['Days of retention', 'Replicated TB', 7, 400, x => x*51.84, '200 MB/s × 3 copies'],
  38: ['Seconds until new pods are ready', 'Queued requests', 90, 45000, x => x*500, '500 excess requests/s'],
  39: ['Busy servers (%)', 'Both busy (%)', 100, 100, x => x*x/100, 'Independent choices: p × p'],
  55: ['Cache miss rate (%)', 'Database reads/s', 100, 100000, x => x*1000, '100,000 reads/s × miss rate'],
  86: ['Seconds of recovery', 'Lag (records)', 300, 900000, x => 900000-3000*x, '15,000 processed/s − 12,000 arriving/s'],
  126: ['Seconds without shedding', 'Queued requests', 60, 30000, x => x*500, '1,500 arrivals/s − 1,000 completions/s']
};

export function illustrate({number, chapter, headline, points, id, decision}) {
  const spec = { headline, kicker: `Q${id.slice(-3)} · ${chapter}`, brand: 'StudyStack  /  The System Design',
    takeaway: decision.split(/(?<=[.?!]) /)[0] };
  if (charts[number]) {
    const [xLabel,yLabel,xMax,yMax,f,formula] = charts[number];
    const ticks = max => Array.from({length:max === 7 ? 8 : 6}, (_,i)=>({value:max === 7 ? i : i*max/5}));
    spec.type = 'chart';
    spec.chart = {xLabel,yLabel,xMax,yMax,formula,xTicks:ticks(xMax),yTicks:ticks(yMax),
      series:[{fillUnder:true,points:Array.from({length:101},(_,i)=>[i*xMax/100,f(i*xMax/100)])}]};
    if (number === 6) spec.chart.markers = [1,10,100].map(x=>({x,y:f(x), label:`${x} ${x===1?'call':'calls'}: ${f(x).toFixed(1)}%`, pos:x===100?'left':'above'}));
  } else if (sequences[number]) {
    spec.type = 'sequence';
    const [people,messages] = sequences[number];
    spec.sequence = {participants: people.split('|'), stepHeight:64, steps: messages.split('|').map(s=>({
      from:+s[0],to:+s[1],label:s.slice(3),kind:s[0]>s[1]?'return':'sync'
    }))};
  } else if (architectures[number]) {
    spec.type = 'architecture';
    const names = architectures[number].split('|');
    spec.zones = points.map(([title,subtitle],i)=>({label:names[i],cards:[{title,subtitle,icon:['globe','server','db'][i],iconTone:['blue','purple','green'][i]}]}));
    spec.flows = [0,1].map(i=>({from:i,to:i+1,label:names[i+3]}));
  } else if (comparisons.has(number)) {
    spec.type = 'table';
    spec.table = {columns:['Key distinction','How it works in this example'],colWeights:[1,3.4],rows:points,highlightColumn:0};
    if(number===143) spec.table = {
      columns:['Current state','Event and guard','Next state','Side effect'], highlightColumn:2,
      rows:[
        ['AVAILABLE','Claim succeeds','HELD','Start expiry timer'],
        ['HELD','Checkout begins','PAYMENT_PENDING','Record attempt ID'],
        ['PAYMENT_PENDING','Paid before expiry','CONFIRMED','Issue ticket once'],
        ['HELD / PAYMENT_PENDING','Deadline passes','EXPIRED','Release seat, resolve money'],
        ['HELD / PAYMENT_PENDING','Cancel or definite decline','CANCELLED','Release seat, reconcile attempt'],
        ['CONFIRMED','Cancellation permitted','CANCELLED','Void ticket, request refund'],
        ['EXPIRED / CANCELLED','Late capture','No change','Reconcile or refund once']
      ]
    };
  } else {
    spec.type = 'flow';
    spec.flow = {steps:points.map(([title,subtitle],i)=>({title,subtitle,tone:['blue','amber','green'][i]}))};
  }
  const alt = `${headline}. ${points[0][0]}: ${points[0][1]}. ${points[2][0]}: ${points[2][1]}.`;
  let svg = renderDiagram({...spec,alt});
  if(spec.type==='table') svg=svg.replaceAll('font-size="15.3"','font-size="19"');
  return {svg,alt,type:spec.type,height:Number(svg.match(/height="(\d+)"/)[1])};
}
