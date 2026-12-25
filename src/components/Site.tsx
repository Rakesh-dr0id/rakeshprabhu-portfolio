import type { CSSProperties } from 'react';
import { Auto } from './Auto';
import { Kolam } from './Kolam';
import { areas, contact, entries, howIBuild, boost, hunt, person, type Area, type Entry, type Link, type Room } from '@/data/site';

const vars = (r: Room) => ({ '--dark': r.dark, '--glow': r.glow, '--accent': r.accent }) as CSSProperties;

function Links({ links }: { links: Link[] }) {
  return (
    <ul className="links">
      {links.map((l) => (
        <li key={l.href}><a className="btn" data-btn="board" href={l.href} {...(l.href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' })} {...(l.href.endsWith('.pdf') ? { download: '' } : {})}><span data-split="">{l.label}</span></a></li>
      ))}
    </ul>
  );
}

/** What stands at the foot of every scene: the bad idea. */
function Toys({ home, play }: { home?: boolean; play?: Entry['play'] }) {
  return (
    <div className="toys">
      {home && <button type="button" className="btn" data-btn="horn" data-honk=""><span data-split="">Honk</span></button>}
      {play && <button type="button" className="btn" data-btn={play.paint} {...(play.act === 'Honk' ? { 'data-honk': '' } : { 'data-play': '' })}><span data-split="">{play.act}</span></button>}
      <button type="button" className="btn" data-btn="boost" data-boost=""><span data-split="">{boost.act}</span></button>
      <button type="button" className="btn" data-btn="chaos" data-chaos=""><span data-split="">Chaos</span></button>
    </div>
  );
}

function RoadControls() {
  return (
    <div className="road" role="group" aria-label="Try the road">
      <div className="bumps">
        <button type="button" className="btn" data-btn="breaker" data-bump="breaker"><span data-split="">Speed breaker</span></button>
        <button type="button" className="btn" data-btn="pothole" data-bump="pothole"><span data-split="">Pothole</span></button>
        <button type="button" className="btn" data-btn="jump" data-jump=""><span data-split="">Jump</span></button>
      </div>
      <label className="speed">
        <span>Speed</span>
        <input id="road-cruise" type="range" min="8" max="48" step="1" defaultValue="32" />
        <span id="road-speed" className="kmh">32 km/h</span>
      </label>
      <p id="road-read" className="read">Drop something in front of the auto.</p>
      <p id="road-score" className="score">0 bumps mapped, 0 marigolds caught</p>
    </div>
  );
}

function EntrySection({ entry: e, scene }: { entry: Entry; scene: number }) {
  return (
    <article id={e.id} className="scene" data-scene={scene} data-area={e.area} style={vars(e.room)} aria-labelledby={`${e.id}-h`}>
      <div className="stage" data-stage="">{e.play && <p className="ask" data-ask="" aria-live="polite">{e.play.hint}</p>}<Toys play={e.play} /></div>
      <div className="panel">
        <h3 id={`${e.id}-h`}>{e.headline}</h3>
        <p className="status"><strong>{e.name}</strong> <span>{e.status}</span></p>
        {e.object === 'road' && <RoadControls />}
        {e.story.map((s) => <p key={s} className="story">{s}</p>)}
        {e.roles && (
          <ul className="roles">
            {e.roles.map((r) => (
              <li key={r.title}>
                <h4>{r.title}</h4>
                <p className="where">{r.place}, {r.when}</p>
                {r.did && <p>{r.did}</p>}
              </li>
            ))}
          </ul>
        )}
        {e.skills && <dl className="skills">{e.skills.map((s) => <div key={s.what}><dt>{s.what}</dt><dd>{s.with}</dd></div>)}</dl>}
        {e.madeWith && <p className="made">Made with {list(e.madeWith)}</p>}
        {e.links && (e.roles ? <div className="sites"><span>Client sites I worked on</span><Links links={e.links} /></div> : <Links links={e.links} />)}
      </div>
    </article>
  );
}

const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

export function Site() {
  const order = Object.keys(areas) as Area[];
  return (
    <>
      <a className="skip" href="#professional">Skip to my work</a>
      <canvas id="world" aria-hidden="true" />
      <div id="tag" hidden aria-hidden="true" />

      <header className="top">
        <a className="me" href="#home" data-for="home">Rakesh<span> Prabhu</span></a>
        <button type="button" id="hunt-open" className="mark" aria-haspopup="dialog"><Kolam /><span data-count="">0/9</span></button>
        <nav aria-label="Areas" className="tabs">
          <ul>
            {order.map((a) => <li key={a}><a href={`#${a}`} data-for={a}>{areas[a].title}</a></li>)}
            <li><a href="#contact" data-for="contact">Contact</a></li>
          </ul>
        </nav>
        <div className="ride" aria-hidden="true"><div className="lane"><i /><button type="button" id="ride" tabIndex={-1}><Auto /></button></div><span id="basket"><svg viewBox="-12 -12 24 24"><g>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <circle key={i} r="4.6" cx={(Math.cos(i * 0.785) * 6.4).toFixed(2)} cy={(Math.sin(i * 0.785) * 6.4).toFixed(2)} />)}</g><circle r="5" className="eye" /></svg><b>0</b></span></div>
        {order.map((a) => (
          <nav key={a} aria-label={`${areas[a].title} work`} className="stops" data-stops={a}>
            <ul>
              {entries.filter((e) => e.area === a).map((e) => (
                <li key={e.id}><a href={`#${e.id}`} data-for={e.id}>{e.name}</a></li>
              ))}
            </ul>
          </nav>
        ))}
      </header>

      <main>
        <section id="home" className="scene home" data-scene={0} style={vars(person.room)}>
          <div className="stage" data-stage=""><p className="hint" aria-hidden="true">Tap anything. Drag to spin.</p><Toys home /></div>
          <div className="panel">
            <h1>{person.name}</h1>
            <p className="lead">{person.intro}</p>
            <ul className="doors">
              {order.map((a) => (
                <li key={a}><a className="btn door" data-btn={a === 'professional' ? 'lorry' : 'sari'} href={`#${a}`}><strong data-split="">{areas[a].title}</strong><span className="line">{areas[a].line}</span></a></li>
              ))}
            </ul>
            <p className="calm"><button type="button" className="quiet" data-plain="">Read it as plain text</button><button type="button" className="quiet" data-sound="" aria-pressed="false">Turn sound on</button><a className="quiet" href={person.resume} target="_blank" rel="noopener" download="">My resume</a></p>
          </div>
        </section>

        {order.map((a) => (
          <section key={a} id={a} className="area" aria-labelledby={`${a}-h`}>
            <h2 id={`${a}-h`}>{areas[a].title}</h2>
            {entries.map((e, i) => e.area === a && <EntrySection key={e.id} entry={e} scene={i + 1} />)}
          </section>
        ))}

        <section id="contact" className="scene" data-scene={entries.length + 1} data-area="contact" style={vars(person.room)} aria-labelledby="contact-h">
          <div className="stage" data-stage=""><Toys /></div>
          <div className="panel">
            <h2 id="contact-h" className="say">{contact.headline}</h2>
            <p className="story">{contact.story} <a className="mail" href={`mailto:${person.email}`}>{person.email}</a></p>
            <p id="garland" className="story" />
            <Links links={[{ label: 'Download resume', href: person.resume }, { label: 'Email me', href: `mailto:${person.email}` }, ...person.links]} />
            <p className="made">{howIBuild}</p>
            <button type="button" className="quiet" data-plain="">Read it as plain text</button>
          </div>
        </section>
      </main>

      <p id="toast" role="status" />
      <dialog id="hunt" aria-labelledby="hunt-h">
        <header>
          <Kolam />
          <div><h2 id="hunt-h" tabIndex={-1}>{hunt.title}</h2><p>{hunt.line}</p></div>
        </header>
        <ul>{hunt.finds.map((f) => <li key={f.id} data-find={f.id}><span>{f.hint}</span></li>)}</ul>
        <div className="row">
          <button type="button" className="btn" data-btn="lorry" data-close=""><span data-split="">Back to the street</span></button>
          <button type="button" className="quiet" data-again="">Start over</button>
        </div>
      </dialog>
    </>
  );
}
