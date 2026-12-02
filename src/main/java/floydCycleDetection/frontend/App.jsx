import React, { useEffect, useRef, useState } from 'react';
import './App.css';

const scenarios = [
    ['cycle', '01 · E points to C'], ['linear', '02 · E points to F'],
    ['empty', '03 · Empty route'], ['self', '04 · A points to itself'],
    ['duplicate', '05 · Two rooms named A'], ['even', '06 · Four rooms, no cycle'],
    ['odd', '07 · Three rooms, no cycle'], ['custom', '08 · Build a route']
];
const phases = { meeting: 'Find the meeting point', start: 'Find the cycle entrance', cycle: 'Measure the cycle', tail: 'Measure the tail', set: 'Check the logbook' };
const functions = { meeting: 'findMeetingPoint', start: 'findCycleStart', cycle: 'cycleLength', tail: 'tailLength', set: 'hasCycleWithHashSet' };
const ns = value => value == null ? '—' : `${value.toLocaleString('en-US')} ns`;
const room = (nodes, id) => id == null || id < 0 ? 'null' : `${nodes[id].name} · #${id}`;

// Layout only. Algorithm steps and object identities come from Java.
function layout(nodes) {
    const n = nodes.length;
    if (!n) return { points: [], width: 900, height: 360, nil: { x: 450, y: 180 } };
    const entry = nodes[n - 1].next;
    if (entry < 0) return { points: nodes.map((_, i) => ({ x: 85 + i * 120, y: 210 })), width: Math.max(900, 200 + n * 120), height: 410, nil: { x: 85 + n * 120, y: 210 } };
    const length = n - entry;
    const radius = Math.max(105, length * 21);
    const cx = 100 + entry * 115 + radius;
    const cy = radius + 100;
    const points = nodes.map((_, i) => {
        if (i < entry) return { x: 85 + i * 115, y: cy };
        if (length === 1) return { x: cx, y: cy };
        const angle = Math.PI + (i - entry) * Math.PI * 2 / length;
        return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
    });
    return { points, width: Math.max(900, cx + radius + 110), height: Math.max(410, cy + radius + 90), nil: { x: 45, y: 55 } };
}
function edge(a, b) {
    if (a === b) return `M ${a.x - 20} ${a.y - 27} C ${a.x - 110} ${a.y - 125}, ${a.x + 110} ${a.y - 125}, ${a.x + 23} ${a.y - 28}`;
    const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy);
    return `M ${a.x + dx / distance * 36} ${a.y + dy / distance * 36} L ${b.x - dx / distance * 43} ${b.y - dy / distance * 43}`;
}
function Trail({ nodes, event, duration, step }) {
    const { points, width, height, nil } = layout(nodes);
    const hareRef = useRef(null), previousRef = useRef(null);
    useEffect(() => {
        const previous = previousRef.current;
        let animation;
        if (previous && previous.nodes === nodes && previous.step + 1 === step && event?.phase === 'meeting' && event.line === 4 && previous.event.fast >= 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const oldId = previous.event.fast, middleId = nodes[oldId].next;
            const route = [oldId, middleId, event.fast].map(id => id >= 0 ? points[id] : nil);
            animation = hareRef.current?.animate(route.map(p => ({ transform: `translate(${p.x + 19}px, ${p.y - 47}px)` })), { duration: Math.min(duration * .8, 700), easing: 'ease-in-out' });
        }
        previousRef.current = { event, nodes, step };
        return () => animation?.cancel();
    }, [event, nodes, step, duration]);
    const counters = event && ['cycle', 'tail', 'set'].includes(event.phase);
    function token(id, kind, emoji, offset) {
        const p = id >= 0 ? points[id] : nil;
        return <g ref={kind === 'hare' ? hareRef : null} className={`token ${kind}`} style={{ transform: `translate(${p.x + offset}px, ${p.y - 47}px)`, transitionDuration: `${Math.min(duration * .65, 600)}ms` }}>
            <rect x="-24" y="-24" width="48" height="37" rx="13"/><text textAnchor="middle" y="2" fontSize="25">{emoji}</text>
        </g>;
    }
    return <div className="trail-scroll"><svg className="trail" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Linked rooms with next arrows and animated algorithm pointers">
        <defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#66728d"/></marker><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#ffffff0c"/></pattern></defs>
        <rect width={width} height={height} fill="url(#grid)"/>
        {nodes.map(node => <path key={`edge-${node.id}`} className="edge" d={edge(points[node.id], node.next < 0 ? nil : points[node.next])} markerEnd="url(#arrow)"/>)}
        <g transform={`translate(${nil.x},${nil.y})`}><rect x="-30" y="-18" width="60" height="36" rx="9" fill="#151c2d" stroke="#45506a"/><text className="null-label" textAnchor="middle" y="5">null</text></g>
        {nodes.map(node => { const p = points[node.id]; const active = event && [event.slow, event.fast, event.current].includes(node.id); return <g key={node.id} transform={`translate(${p.x},${p.y})`}>
            <circle className={`node ${active ? 'active' : ''} ${event?.visited.includes(node.id) ? 'visited' : ''}`} r="33"/>
            <text className="node-label" textAnchor="middle" y="5">{node.name}</text>
            <text className="object-id" textAnchor="middle" y="54">object #{node.id}{node.id === 0 ? ' · head' : ''}</text>
        </g>; })}
        {event && !counters && <>{token(event.slow, 'tortoise', '🐢', -19)}{token(event.fast, 'hare', '🐇', 19)}</>}
        {event && counters && token(event.current, 'walker', '📍', 0)}
        {!nodes.length && <text x={width / 2} y="270" textAnchor="middle" className="empty-label">head is null · no rooms to visit</text>}
    </svg></div>;
}

export default function App() {
    const [scenario, setScenario] = useState('cycle');
    const [method, setMethod] = useState('floyd');
    const [size, setSize] = useState(8), [entry, setEntry] = useState(2);
    const [data, setData] = useState(null), [error, setError] = useState('');
    const [loading, setLoading] = useState(true), [refresh, setRefresh] = useState(0);
    const [step, setStep] = useState(0), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(650);
    const [runs, setRuns] = useState(null), [benchmarkLoading, setBenchmarkLoading] = useState(false), [benchmarkError, setBenchmarkError] = useState('');
    const logRef = useRef(null), benchmarkController = useRef(null);
    useEffect(() => () => benchmarkController.current?.abort(), []);
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true); setPlaying(false); setError(''); setData(null); setStep(0);
        fetch(`/api/journey?scenario=${scenario}&method=${method}&size=${size}&entry=${entry}`, { signal: controller.signal })
            .then(async r => { if (!r.ok) throw new Error('Java could not load this route.'); return r.json(); })
            .then(result => { setData(result); setLoading(false); })
            .catch(e => { if (e.name !== 'AbortError') { setError('Cannot reach Java. Run FloydServer.java in IntelliJ, then click Refresh.'); setLoading(false); } });
        return () => controller.abort();
    }, [scenario, method, size, entry, refresh]);
    const events = data?.events ?? [], event = events[step];
    const done = !!data && step === events.length - 1;
    useEffect(() => {
        if (!playing || !data) return;
        if (done) { setPlaying(false); return; }
        const timer = setTimeout(() => setStep(s => s + 1), speed);
        return () => clearTimeout(timer);
    }, [playing, data, done, speed, step]);
    useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [step]);
    const phase = event?.phase ?? (method === 'set' ? 'set' : 'meeting');
    const nodes = data?.nodes ?? [];
    const timing = data?.timings[functions[phase]];
    async function benchmark() {
        benchmarkController.current?.abort();
        const controller = new AbortController(); benchmarkController.current = controller;
        setBenchmarkLoading(true); setBenchmarkError(''); setRuns(null);
        try {
            const response = await fetch('/api/benchmark', { signal: controller.signal });
            if (!response.ok) throw new Error();
            setRuns(await response.json());
        } catch (e) { if (e.name !== 'AbortError') setBenchmarkError('Benchmark failed. Check that FloydServer is running.'); }
        finally { if (!controller.signal.aborted) setBenchmarkLoading(false); }
    }
    return <div className="app">
        <header><a className="brand" href="#"><span className="brand-mark">↻</span> ALGORITHM FIELD NOTES <span className="chapter">/ 02</span></a><span className="header-note">Linked lists · Java + React</span></header>
        <main>
            <section className="intro"><div><div className="eyebrow">FLOYD’S CYCLE DETECTION</div><h1>Two travellers.<br/><em>One loop to find.</em></h1><p>A tortoise takes one hop. A hare takes two.<br/>Follow your Java code, one statement at a time.</p></div><div className="hero-art" aria-hidden="true"><span>🐢</span><div className="orbit">↻</div><span>🐇</span><small>SLOW & STEADY MEETS FAST & CURIOUS</small></div></section>
            <section className="toolbar" aria-label="Route settings">
                <label>ROUTE<select value={scenario} onChange={e => setScenario(e.target.value)}>{scenarios.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
                <div className="method-switch" aria-label="Algorithm">{[['floyd','🐢 + 🐇 Floyd'], ['set','▤ HashSet']].map(([v, label]) => <button key={v} className={method === v ? 'selected' : ''} onClick={() => setMethod(v)}>{label}</button>)}</div>
                {scenario === 'custom' && <><label>ROOMS<input aria-label="Number of rooms" type="number" min="1" max="18" value={size} onChange={e => { const n = Math.max(1, Math.min(18, Number(e.target.value) || 1)); setSize(n); setEntry(old => Math.min(old, n - 1)); }}/></label><label>LAST ROOM POINTS TO<select value={entry} onChange={e => setEntry(Number(e.target.value))}><option value={-1}>null · no cycle</option>{Array.from({ length: size }, (_, i) => <option key={i} value={i}>Rum {i}</option>)}</select></label></>}
                <button className="refresh" onClick={() => setRefresh(x => x + 1)}>↻ Refresh</button>
            </section>
            {error && <div className="error" role="alert">{error}</div>}
            <div className="workspace">
                <section className="panel visual-panel"><div className="panel-heading"><div><span className="eyebrow">THE ROUTE</span><h2>{loading ? 'Preparing the trail…' : phases[phase]}</h2></div><span className={`status ${done ? 'finished' : ''}`}>{loading ? 'Connecting' : done ? 'Complete' : playing ? 'Playing' : 'Paused'}</span></div>
                    <div className="legend">{phase === 'start' ? <><span className="green">🐢 fromHead · 1 hop</span><span className="purple">🐇 fromMeeting · 1 hop</span></> : ['cycle','tail','set'].includes(phase) ? <span className="gold">📍 current pointer</span> : <><span className="green">🐢 tortoise · 1 hop</span><span className="purple">🐇 hare · 2 hops</span></>}<span>→ next reference</span></div>
                    <Trail nodes={nodes} event={event} duration={speed} step={step}/>
                    <div className="narration" aria-live="polite"><span className="event-number">{String(step + 1).padStart(2, '0')}</span><p>{loading ? 'Loading steps from your Java server…' : event?.message ?? 'Start Java to explore this route.'}</p></div>
                    <div className="controls"><button className="primary" disabled={!data} onClick={() => { if (done) setStep(0); setPlaying(p => !p); }}>{playing ? 'Ⅱ Pause' : done ? '↻ Replay' : '▶ Play'}</button><button disabled={!data || step === 0} onClick={() => { setPlaying(false); setStep(s => Math.max(0, s - 1)); }}>← Back</button><button disabled={!data || done} onClick={() => { setPlaying(false); setStep(s => s + 1); }}>Step →</button><button disabled={!data} onClick={() => { setPlaying(false); setStep(0); }}>Reset</button><label className="speed">PACE<select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={1200}>Slow</option><option value={650}>Normal</option><option value={200}>Fast</option></select></label></div>
                    <div className="scrubber"><input aria-label="Animation step" type="range" min="0" max={Math.max(0, events.length - 1)} value={step} disabled={!data} onChange={e => { setPlaying(false); setStep(Number(e.target.value)); }}/><span>{data ? step + 1 : 0} / {events.length}</span></div>
                </section>
                <section className="panel terminal"><div className="terminal-heading"><div className="dots"><i/><i/><i/></div><span>FloydLinkedList.java</span><span className="java-tag">JAVA</span></div><div className="terminal-subtitle">{functions[phase]}() <span>statement trace</span></div>
                    <div className="code" aria-label="Executing Java code">{(data?.code[phase] ?? []).map((line, i) => <div key={`${phase}-${i}`} className={event?.line === i ? 'code-line executing' : 'code-line'}><span className="line-number">{i + 1}</span><code>{line || ' '}</code><span className="execution-marker">{event?.line === i ? '◀' : ''}</span></div>)}</div>
                    <div className="variables">{['cycle','tail','set'].includes(phase) ? <><span>current <b>{room(nodes, event?.current)}</b></span><span>{phase === 'set' ? 'visited.size' : phase === 'cycle' ? 'length' : 'count'} <b>{event?.count ?? 0}</b></span></> : <><span className="green">{phase === 'start' ? 'fromHead' : 'tortoise'} <b>{room(nodes, event?.slow)}</b></span><span className="purple">{phase === 'start' ? 'fromMeeting' : 'hare'} <b>{room(nodes, event?.fast)}</b></span></>}</div>
                    {phase === 'set' && <div className="logbook">visited = {'{'}{event?.visited.map(id => room(nodes, id)).join(', ')}{'}'}</div>}
                    <div className="log-title">EXECUTION LOG <span>step {data ? step + 1 : 0}</span></div><div className="log" ref={logRef}>{events.slice(0, step + 1).map((e, i) => <p key={i} className={i === step ? 'latest' : ''}><span>{String(i + 1).padStart(2, '0')}</span>{e.message}</p>)}</div>
                </section>
            </div>
            <section className="results" aria-label="Results"><div><span className="eyebrow">{done ? 'RESULT' : 'PROGRESS'}</span><strong>{done ? (data.summary.hasCycle ? '↻ Cycle found' : '→ No cycle') : 'Follow the trail'}</strong></div><div><span>Meeting point</span><strong>{done && method === 'floyd' ? room(nodes, data.summary.meeting) : '—'}</strong></div><div><span>Cycle entrance</span><strong>{done && method === 'floyd' ? room(nodes, data.summary.start) : '—'}</strong></div><div><span>Cycle / tail length</span><strong>{done && method === 'floyd' && data.summary.hasCycle ? `${data.summary.cycleLength} / ${data.summary.tailLength} hops` : '—'}</strong></div></section>
            <section className="timing-panel"><div><div className="eyebrow">JAVA EXECUTION TIME</div><h2>{ns(timing)}</h2><p>{functions[phase]}() · System.nanoTime() difference</p></div><div className="timing-note">Measured on the original Java method, with tracing off. Playback, HTTP and building the list are excluded. Short runs vary with JVM warmup and clock resolution.</div></section>
            <section className="panel benchmark"><div className="benchmark-top"><div><span className="eyebrow">OPGAVE 4 · FLOYD VS LOGBOG</span><h2>A million rooms. Two approaches.</h2><p>1,000,000 nodes · cycle starts at room 400,000 · 5 runs</p></div><button disabled={benchmarkLoading} onClick={benchmark}>{benchmarkLoading ? 'Running Java benchmark…' : 'Run benchmark →'}</button></div>{benchmarkError && <p className="error" role="alert">{benchmarkError}</p>}{runs && <div className="table-scroll"><table><thead><tr><th>Run</th><th>Floyd · O(1) extra space</th><th>HashSet · O(n) extra space</th><th>Cycle detected</th></tr></thead><tbody>{runs.map(run => <tr key={run.run}><td>{run.run}</td><td className="green">{ns(run.floydNs)}<small>{(run.floydNs / 1e6).toFixed(3)} ms</small></td><td className="purple">{ns(run.setNs)}<small>{(run.setNs / 1e6).toFixed(3)} ms</small></td><td>Floyd: {String(run.floyd)} · HashSet: {String(run.set)}</td></tr>)}</tbody></table></div>}<p className="footnote">Matches Main.bigRoom(): fixed order, Floyd then HashSet. These are illustrative JVM timings; five runs are not a rigorous performance study.</p></section>
            <footer><span>Object identity matters. Same name ≠ same node.</span><span>🐢 1 hop · 🐇 2 hops · O(n) time</span></footer>
        </main>
    </div>;
}
