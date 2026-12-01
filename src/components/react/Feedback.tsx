import {markScrollbar} from './client';
import {useEffect, useId, useRef, useState, type FormEvent, type MouseEvent} from 'react';
import {BusyLabel} from './Busy';

type Note = {kind: 'ok' | 'error'; text: string};

const MAX_LENGTH = 10000;

/** "Send feedback" in the footer, with its dialog. */
export default function Feedback() {
  // The dialog mounts on first use; `open` drives showModal and close.
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const noteId = `${id}-note`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      markScrollbar();
      dialog.showModal();
      // On a pointer device a field is the first stop; on touch it would raise the keyboard.
      if (window.matchMedia('(pointer: fine)').matches) nameRef.current?.focus();
    }
    else if (!open && dialog.open) dialog.close();
  }, [open, mounted]);

  const show = () => {
    setMounted(true);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setNote(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!message.trim()) {
      setNote({kind: 'error', text: 'Write a message before sending.'});
      messageRef.current?.focus();
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name, message}),
      });
      if (res.ok) {
        setNote({kind: 'ok', text: 'Thanks. Your feedback was sent.'});
        setName('');
        setMessage('');
      } else if (res.status === 400) {
        setNote({kind: 'error', text: 'The message is too long. Shorten it to 10,000 characters or fewer.'});
      } else {
        setNote({kind: 'error', text: 'The message was not sent. Check your connection and try again.'});
      }
    } catch {
      setNote({kind: 'error', text: 'The message was not sent. Check your connection and try again.'});
    } finally {
      setBusy(false);
    }
  };

  const onDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) close();
  };

  const invalid = note?.kind === 'error' && !message.trim();

  return (
    <>
      <button type="button" className="link-btn" onClick={show} aria-haspopup="dialog">
        Send feedback
      </button>
      {mounted && (
        <dialog
          ref={dialogRef}
          className="feedback-dialog"
          aria-labelledby={titleId}
          onClose={() => {
            setOpen(false);
            setNote(null);
          }}
          onClick={onDialogClick}
        >
          <div className="feedback-head">
            <h2 className="title-sub" id={titleId}>Send feedback</h2>
            <button type="button" className="btn btn-text feedback-close" onClick={close}>Close</button>
          </div>
          <p className="text-small feedback-lead">Tell me what is unclear, broken or missing on this site.</p>
          <form className="feedback-form" onSubmit={submit} noValidate>
            <div className="feedback-row">
              <label className="feedback-label" htmlFor={`${id}-name`}>Name <span className="feedback-optional">(optional)</span></label>
              <input
                id={`${id}-name`}
                ref={nameRef}
                className="field feedback-field"
                type="text"
                name="name"
                autoComplete="name"
                maxLength={120}
                value={name}
                onChange={event => setName(event.target.value)}
              />
            </div>
            <div className="feedback-row">
              <label className="feedback-label" htmlFor={`${id}-message`}>Message</label>
              <textarea
                id={`${id}-message`}
                ref={messageRef}
                className="field feedback-field feedback-textarea"
                name="message"
                rows={5}
                maxLength={MAX_LENGTH}
                aria-invalid={invalid || undefined}
                aria-describedby={noteId}
                value={message}
                onChange={event => setMessage(event.target.value)}
              />
            </div>
            <div className="feedback-actions">
              <button type="submit" className="btn btn-secondary feedback-submit" aria-busy={busy || undefined}>
                <BusyLabel busy={busy}>Send feedback</BusyLabel>
              </button>
              <p id={noteId} className="form-note" role="status" data-state={note?.kind}>{note?.text}</p>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
