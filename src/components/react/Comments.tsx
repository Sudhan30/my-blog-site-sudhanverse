import {useCallback, useEffect, useId, useRef, useState, type FormEvent} from 'react';
import {BusyLabel} from './Busy';
import {getClientId, previousNames, rememberName, resolveDisplayName, storage, timeAgo} from './client';
import {setCommentCount} from './engagement';
import {EMPTY_LINE, LOAD_ERROR, PER_PAGE, SORTS, SUMMARY_TITLE, pageLabel, showThreadControls, summaryMeta, type Sort} from './thread';

type Comment = {id: number; display_name?: string; content?: string; created_at: string; like_count?: number; user_liked?: boolean};
type Page = {page: number; total: number; totalPages: number};
type FormError = {text: string; field: 'name' | 'text' | null};
type Summary = {summary: string; commentCount: number; updatedAt: string};

const NOT_POSTED = 'The comment was not posted. Check your connection and try again.';

export default function Comments({slug, initialCount}: {slug: string; initialCount: number}) {
  const base = `/api/posts/${encodeURIComponent(slug)}`;
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [page, setPage] = useState<Page>({page: 1, total: initialCount, totalPages: 0});
  const [sort, setSort] = useState<Sort>('recent');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [alias, setAlias] = useState('');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [listStatus, setListStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reactionError, setReactionError] = useState<{id: number; text: string} | null>(null);
  const requestId = useRef(0);
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const id = useId();

  const load = useCallback(
    async (p: number, s: Sort) => {
      const request = ++requestId.current;
      setListStatus('loading');
      try {
        const res = await fetch(`${base}/comments?page=${p}&limit=${PER_PAGE}&sort=${s}&clientId=${encodeURIComponent(getClientId())}&_t=${Date.now()}`);
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.comments)) throw new Error('Comments unavailable');
        if (request !== requestId.current) return;
        setListStatus('ready');
        const total = data.pagination?.total || 0;
        setComments(data.comments || []);
        setPage({page: p, total, totalPages: data.pagination?.totalPages || 0});
        setCommentCount(total);
      } catch {
        if (request === requestId.current) setListStatus('error');
      }
    },
    [base],
  );

  const loadSummary = useCallback(async () => {
    try {
      const data = await (await fetch(`${base}/summary`)).json();
      setSummary(data.summary ? data : null);
    } catch {
      setSummary(null);
    }
  }, [base]);

  useEffect(() => {
    load(1, 'recent');
    loadSummary();
    resolveDisplayName().then(n => {
      setAlias(n);
      setName(n);
    });
  }, [load, loadSummary]);

  const changeSort = (value: Sort) => {
    if (value === sort) return;
    setSort(value);
    load(1, value);
  };

  const changePage = (p: number) => {
    load(p, sort);
    // Always instant: a smooth scroll would ignore reduced motion. Land on the first new comment.
    (listRef.current ?? sectionRef.current)?.scrollIntoView({behavior: 'auto', block: 'start'});
  };

  const likeComment = async (c: Comment) => {
    setReactionError(null);
    try {
      const res = await fetch(`/api/comments/${c.id}/likes`, {
        method: c.user_liked ? 'DELETE' : 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({clientId: getClientId()}),
      });
      if (!res.ok) throw new Error('Reaction failed');
      const data = await res.json();
      setComments(list => (list || []).map(x => (x.id === c.id ? {...x, like_count: data.count, user_liked: data.liked} : x)));
    } catch {
      setReactionError({id: c.id, text: 'Your like was not saved. Check your connection and try again.'});
    }
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    if (!text.trim()) {
      setError({text: 'Write a comment before posting.', field: 'text'});
      textRef.current?.focus();
      return;
    }
    const custom = name.trim();
    const finalName = custom || alias || 'Anonymous';
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${base}/comments`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name: finalName, comment: text, clientId: getClientId()}),
      });
      if (!res.ok) {
        if (res.status === 409) {
          setError({text: 'That name is already used by another reader. Choose a different name.', field: 'name'});
          nameRef.current?.focus();
        } else {
          setError({text: NOT_POSTED, field: null});
        }
        return;
      }
      if (custom && custom !== alias) {
        // The reader renamed themselves: remember the old alias and rename their earlier comments.
        if (alias) rememberName(alias);
        storage.write('blog-display-name', custom);
        setAlias(custom);
        fetch('/api/update-display-name', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({clientId: getClientId(), newDisplayName: custom}),
        }).catch(() => {});
      }
      setText('');
      setSort('recent');
      await load(1, 'recent');
      loadSummary();
    } catch {
      setError({text: NOT_POSTED, field: null});
    } finally {
      setBusy(false);
    }
  };

  const mine = previousNamesSafe();
  const shownName = (c: Comment) => (alias && c.display_name && mine.includes(c.display_name) ? alias : c.display_name || 'Anonymous');
  const controls = showThreadControls(page.total);
  const empty = listStatus === 'ready' && !comments?.length;

  return (
    <section className="comments" id="comments-section" ref={sectionRef} aria-labelledby={`${id}-title`}>
      <div className="comments-head">
        <h2 className="title-section" id={`${id}-title`}>
          Comments
          {controls && <span className="comments-count"> ({page.total})</span>}
        </h2>
        {controls && (
          <div className="comments-sort" role="group" aria-label="Sort comments">
            {SORTS.map(s => (
              <button key={s.value} type="button" className="btn btn-text comments-sort-option" aria-pressed={sort === s.value} onClick={() => changeSort(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {controls && summary && (
        <aside className="comment-summary" aria-label="AI summary of the comments">
          <h3 className="title-sub">{SUMMARY_TITLE}</h3>
          <p className="text-small">{summary.summary}</p>
          <p className="comment-summary-meta">{summaryMeta(summary.commentCount, summary.updatedAt)}</p>
        </aside>
      )}

      {empty && <p className="comments-empty text-small">{EMPTY_LINE}</p>}

      <form className="comment-form" onSubmit={submit} noValidate>
        <div className="comment-field">
          <label className="comment-label" htmlFor={`${id}-name`}>Name</label>
          <input
            id={`${id}-name`}
            ref={nameRef}
            className="field"
            type="text"
            name="name"
            autoComplete="nickname"
            maxLength={60}
            aria-invalid={error?.field === 'name' ? true : undefined}
            aria-describedby={[alias ? `${id}-hint` : '', error?.field === 'name' ? `${id}-note` : ''].filter(Boolean).join(' ') || undefined}
            value={name}
            onChange={e => setName(e.target.value)}
          />
          {alias && <p className="comment-hint" id={`${id}-hint`}>Posting as {alias}. Change it here if you like.</p>}
        </div>
        <div className="comment-field">
          <label className="comment-label" htmlFor={`${id}-text`}>Comment</label>
          <textarea
            id={`${id}-text`}
            ref={textRef}
            className="field comment-textarea"
            name="comment"
            rows={4}
            maxLength={2000}
            placeholder="Write a comment"
            aria-invalid={error?.field === 'text' ? true : undefined}
            aria-describedby={error?.field === 'text' ? `${id}-note` : undefined}
            value={text}
            onChange={e => setText(e.target.value)}
          />
        </div>
        <div className="comment-form-actions">
          <button type="submit" className="btn btn-secondary comment-submit" aria-busy={busy || undefined}>
            <BusyLabel busy={busy}>Post comment</BusyLabel>
          </button>
          <p id={`${id}-note`} className="form-note" role="alert" data-state={error ? 'error' : undefined}>{error?.text}</p>
        </div>
      </form>

      <noscript>
        <p className="comments-nojs text-small">Comments need JavaScript.</p>
      </noscript>

      <div className="comment-list">
        {listStatus === 'loading' && !comments && <p className="comments-status text-small" role="status">Loading comments</p>}
        {listStatus === 'error' && (
          <p className="comments-status text-small" role="alert" data-state="error">{LOAD_ERROR}</p>
        )}
        {comments && comments.length > 0 && (
          <ol className="comment-items" ref={listRef} aria-busy={listStatus === 'loading' || undefined}>
            {comments.map(c => (
              <li className="comment" key={c.id}>
                <div className="comment-meta">
                  <span className="comment-author">{shownName(c)}</span>
                  <time className="comment-date" dateTime={c.created_at}>{timeAgo(c.created_at)}</time>
                </div>
                <p className="comment-text text-small">{c.content}</p>
                <button
                  type="button"
                  className="btn btn-text comment-like"
                  aria-pressed={!!c.user_liked}
                  onClick={() => likeComment(c)}
                >
                  {c.user_liked ? 'Liked' : 'Like'}
                  {c.like_count ? <span className="comment-like-count">{c.like_count}</span> : null}
                </button>
                {reactionError?.id === c.id && <p className="form-note" role="alert" data-state="error">{reactionError.text}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>

      {page.totalPages > 1 && (
        <nav className="comment-pages" aria-label="Comment pages">
          <button type="button" className="btn btn-secondary" disabled={page.page <= 1} onClick={() => changePage(page.page - 1)}>Previous</button>
          <span className="comment-pages-label" aria-live="polite">{pageLabel(page.page, page.totalPages)}</span>
          <button type="button" className="btn btn-secondary" disabled={page.page >= page.totalPages} onClick={() => changePage(page.page + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}

function previousNamesSafe(): string[] {
  return typeof window === 'undefined' ? [] : previousNames();
}
