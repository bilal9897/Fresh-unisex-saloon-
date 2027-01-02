'use client';

import { useRef, useState } from 'react';
import './review.css';

const quick = ['Hair Cut', 'Beard', 'Hair Color'];
const feelings = ['', 'very disappointed', 'disappointed', 'neutral', 'happy', 'very happy'];

export default function ReviewForm({ destination, logo, services }: {
  destination: string; logo: string; services: string[];
}) {
  const [selected, select] = useState<string[]>([]);
  const [rating, rate] = useState(0);
  const [manual, edit] = useState<string | null>(null);
  const [notice, announce] = useState('');
  const more = useRef<HTMLDialogElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const extras = [...new Set(services)].filter(s => !quick.includes(s));
  const list = new Intl.ListFormat('en-IN').format(selected);
  const draft = rating && list
    ? 'I visited Fresh Salon for ' + list + '. Overall, I felt ' + feelings[rating] + ' about my experience.'
    : '';
  const value = manual ?? draft;
  function chip(name: string) {
    const active = selected.includes(name);
    return <button key={name} aria-pressed={active} onClick={() => {
      announce('');
      select(active ? selected.filter(s => s !== name) : [...selected, name]);
    }}>{active && '✓ '}{name}</button>;
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      announce('Copied. Paste your review on Google.');
    } catch {
      area.current?.select();
      announce('Select Copy, then paste on Google.');
    }
  }
  return <main className="freshReview">
    <header><img alt="Fresh Salon" src={logo} />
      <button onClick={() => help.current?.showModal()}>ⓘ Help</button>
      <a href={destination}>Skip ›</a>
    </header>
    <section>
      <h1>Share your experience</h1>
      <p>How was your visit?</p>
    </section>
    <article>
      <h2>Select service</h2>
      <div className="choices">{quick.map(chip)}
        <button onClick={() => more.current?.showModal()}>More ›</button>
      </div>
      {selected.some(s => !quick.includes(s)) &&
        <div className="extra">{selected.filter(s => !quick.includes(s)).map(chip)}</div>}
      <h2>Your rating</h2>
      <div className="stars">{[1,2,3,4,5].map(n =>
        <button key={n} aria-label={n + ' out of 5'} aria-pressed={rating === n}
          onClick={() => {rate(n); announce('');}}>{rating >= n ? '★' : '☆'}</button>)}</div>
      <h2>Your review</h2>
      <div className="modes">
        <button aria-pressed={manual === null} onClick={() => {
          if (!manual || manual === draft || window.confirm('Replace your written review with a new draft?')) {
            edit(null); announce('');
          }
        }}>✧ Auto Generate</button>
        <button aria-pressed={manual !== null} onClick={() => {
          edit(manual ?? ''); announce(''); area.current?.focus();
        }}>Write My Own</button>
      </div>
      <textarea aria-label="Your review" ref={area} data-clarity-mask="true"
        placeholder={manual === null ? 'Choose a service and rating, or type your own review.' : 'Tell us about your visit…'}
        value={value} onChange={e => {edit(e.target.value); announce('');}} />
      <div className="actions">
        {value.trim() && <button onClick={copy}>Copy</button>}
        <a href={destination} target="_blank" rel="noopener noreferrer">Review on Google ↗</a>
      </div>
      <small role="status">{notice || 'Copy your text, then paste and post it on Google.'}</small>
    </article>
    <dialog ref={more} aria-label="All services">
      <h2>More services</h2>
      <div className="catalog">{extras.map(chip)}</div>
      <button onClick={() => more.current?.close()}>Done</button>
    </dialog>
    <dialog ref={help} aria-label="How to review">
      <h2>How to review</h2>
      <p>Choose your services and stars for an editable draft, or write your own. Check that it reflects your visit. Copy it, open Google, choose your rating there and paste your text. Skip opens Google directly.</p>
      <button onClick={() => help.current?.close()}>Got it</button>
    </dialog>
  </main>;
}
