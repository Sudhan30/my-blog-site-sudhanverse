import {useId, useRef, useState, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Shell} from './Shell';

type Note = {kind: 'ok' | 'error'; text: string; field?: boolean};

type Props = {
  /** stack (default): the label sits above the field and button. row: label, field and button in one row. */
  layout?: 'stack' | 'row';
  /** Visible label. Without it the label is "Email address" and visually hidden. */
  label?: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BAD_EMAIL = 'Enter an email address, for example you@example.com.';
const NOT_SENT = 'The sign up did not go through. Check your connection and try again.';

export default function Newsletter({layout = 'stack', label}: Props) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const noteId = `${useId()}-note`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const address = email.trim();
    if (!EMAIL.test(address)) {
      setNote({kind: 'error', field: true, text: BAD_EMAIL});
      inputRef.current?.focus();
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
        setNote({kind: 'error', field: true, text: BAD_EMAIL});
        inputRef.current?.focus();
      } else {
        setNote({kind: 'error', text: NOT_SENT});
      }
    } catch {
      setNote({kind: 'error', text: NOT_SENT});
    } finally {
      setBusy(false);
    }
  };

  // A field error rides on the Astryx field (border, message and aria-describedby).
  // Success and connection notes sit below in a status line.
  const fieldError = note?.field ? {type: 'error' as const, message: note.text} : undefined;
  const line = note && !note.field ? note : null;

  return (
    <Shell>
      <div className={`newsletter newsletter-${layout}`}>
        <form className="newsletter-form" onSubmit={submit} noValidate>
          <TextInput
            ref={inputRef}
            type="email"
            label={label || 'Email address'}
            isLabelHidden={!label}
            placeholder="you@example.com"
            htmlName="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={value => setEmail(value)}
            status={fieldError}
            aria-describedby={line ? noteId : undefined}
          />
          <Button type="submit" variant="primary" label="Subscribe" isLoading={busy} className="newsletter-submit" />
        </form>
        <noscript>
          <p className="newsletter-nojs text-small">Subscribing needs JavaScript. The <a className="link-inline" href="/rss.xml">RSS feed</a> works without it.</p>
        </noscript>
        <p id={noteId} className="form-note" role="status" data-state={line?.kind}>{line?.text}</p>
      </div>
    </Shell>
  );
}
