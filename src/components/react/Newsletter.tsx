import {useId, useState, type FormEvent} from 'react';
import {BusyLabel} from './Busy';

type Note = {kind: 'ok' | 'error'; text: string; field?: boolean};

type Props = {
  /** stack (default): the label sits above the field and button. row: label, field and button in one row. */
  layout?: 'stack' | 'row';
  /** Visible label. Without it the label is "Email address" and visually hidden. */
  label?: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Newsletter({layout = 'stack', label}: Props) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const id = useId();
  const fieldId = `${id}-email`;
  const noteId = `${id}-note`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const address = email.trim();
    if (!EMAIL.test(address)) {
      setNote({kind: 'error', field: true, text: 'Enter an email address, for example you@example.com.'});
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: address}),
      });
      if (res.ok) {
        setNote({kind: 'ok', text: 'Subscribed. You will get an email when the next post is published.'});
        setEmail('');
      } else if (res.status === 400) {
        setNote({kind: 'error', field: true, text: 'Enter an email address, for example you@example.com.'});
      } else {
        setNote({kind: 'error', text: 'The sign up did not go through. Check your connection and try again.'});
      }
    } catch {
      setNote({kind: 'error', text: 'The sign up did not go through. Check your connection and try again.'});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`newsletter newsletter-${layout}`}>
      <form className="newsletter-form" onSubmit={submit} noValidate>
        <label className={label ? 'newsletter-label' : 'visually-hidden'} htmlFor={fieldId}>
          {label || 'Email address'}
        </label>
        <div className="newsletter-controls">
          <input
            id={fieldId}
            className="field newsletter-field"
            type="email"
            name="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            aria-invalid={note?.field || undefined}
            aria-describedby={noteId}
            onChange={event => setEmail(event.target.value)}
          />
          <button type="submit" className="btn btn-primary newsletter-submit" aria-busy={busy || undefined}>
            <BusyLabel busy={busy}>Subscribe</BusyLabel>
          </button>
        </div>
      </form>
      <noscript>
        <p className="newsletter-nojs text-small">Subscribing needs JavaScript. The <a className="link-inline" href="/rss.xml">RSS feed</a> works without it.</p>
      </noscript>
      <p id={noteId} className="form-note" role="status" data-state={note?.kind}>{note?.text}</p>
    </div>
  );
}
