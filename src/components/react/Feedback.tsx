import {markScrollbar, rememberFocus} from './client';
import {useId, useRef, useState, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Shell} from './Shell';
import {TextButton} from './TextButton';

type Note = {kind: 'ok' | 'error'; text: string; field?: boolean};

const MAX_LENGTH = 10000;
const NAME_LENGTH = 120;

/** "Send feedback" in the footer, with its dialog. */
export default function Feedback() {
  // The dialog mounts on first use; `open` drives the Astryx Dialog.
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  // On a pointer device the name field is the first stop; on touch it would raise the keyboard.
  const [focusName, setFocusName] = useState(false);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const restoreFocus = useRef<() => void>(() => {});
  const noteId = `${useId()}-note`;

  const show = () => {
    markScrollbar();
    restoreFocus.current = rememberFocus();
    setFocusName(window.matchMedia('(pointer: fine)').matches);
    setMounted(true);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setNote(null);
    restoreFocus.current();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!message.trim()) {
      setNote({kind: 'error', field: true, text: 'Write a message before sending.'});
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
        setNote({kind: 'error', field: true, text: 'The message is too long. Shorten it to 10,000 characters or fewer.'});
      } else {
        setNote({kind: 'error', text: 'The message was not sent. Check your connection and try again.'});
      }
    } catch {
      setNote({kind: 'error', text: 'The message was not sent. Check your connection and try again.'});
    } finally {
      setBusy(false);
    }
  };

  const fieldError = note?.field ? {type: 'error' as const, message: note.text} : undefined;
  const line = note && !note.field ? note : null;

  return (
    <Shell>
      <button type="button" className="link-btn" onClick={show} aria-haspopup="dialog">
        Send feedback
      </button>
      <noscript>
        <span className="feedback-nojs">Sending feedback needs JavaScript.</span>
      </noscript>
      {mounted && (
        <Dialog
          isOpen={open}
          onOpenChange={next => {
            if (!next) close();
          }}
          purpose="info"
          width={448}
          padding={0}
          position={{top: '12vh'}}
          className="feedback-dialog"
        >
          <DialogHeader title={<span className="title-sub">Send feedback</span>} endContent={<TextButton label="Close" className="feedback-close" onClick={close} />} />
          <div className="feedback-dialog-body">
          <p className="text-small feedback-lead">Tell me what is unclear, broken or missing on this site.</p>
          <form className="feedback-form" onSubmit={submit} noValidate>
            <TextInput
              label="Name"
              isOptional
              htmlName="name"
              autoComplete="name"
              hasAutoFocus={focusName}
              value={name}
              onChange={value => setName(value.slice(0, NAME_LENGTH))}
            />
            <TextArea
              ref={messageRef}
              label="Message"
              htmlName="message"
              rows={5}
              htmlMaxLength={MAX_LENGTH}
              value={message}
              onChange={value => setMessage(value)}
              status={fieldError}
              aria-describedby={line ? noteId : undefined}
            />
            <div className="feedback-actions">
              <Button type="submit" variant="secondary" label="Send feedback" isLoading={busy} className="feedback-submit" />
              <p id={noteId} className="form-note" role="status" data-state={line?.kind}>{line?.text}</p>
            </div>
          </form>
          </div>
        </Dialog>
      )}
    </Shell>
  );
}
