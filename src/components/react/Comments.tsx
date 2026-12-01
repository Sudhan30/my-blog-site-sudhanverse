import {useCallback, useEffect, useId, useRef, useState, type FocusEvent, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Shell} from './Shell';
import {TextButton} from './TextButton';
import {getClientId, peekClientId, peekDisplayName, previousNames, rememberName, resolveDisplayName, storage, timeAgo} from './client';
import {setCommentCount} from './engagement';
import {EMPTY_COMMENT, EMPTY_LINE, LOAD_ERROR, NAME_HINT, PER_PAGE, SORTS, SUMMARY_TITLE, pageLabel, postError, showThreadControls, summaryMeta, type PostError, type Sort} from './thread';

type Comment = {id: number; display_name?: string; content?: string; created_at: string; like_count?: number; user_liked?: boolean};
type Page = {page: number; total: number; totalPages: number};
type Summary = {summary: string; commentCount: number; updatedAt: string};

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
  const [error, setError] = useState<PostError | null>(null);
  const [listStatus, setListStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reactionError, setReactionError] = useState<{id: number; text: string} | null>(null);
  const requestId = useRef(0);
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pagerRef = useRef<HTMLElement>(null);
  const failureRef = useRef<HTMLParagraphElement>(null);
  const id = useId();

  const load = useCallback(
    async (p: number, s: Sort): Promise<boolean> => {
      const request = ++requestId.current;
      setListStatus('loading');
      try {
        // Reading never creates a reader id: send one only when this browser already has it.
        const reader = peekClientId();
        const who = reader ? `&clientId=${encodeURIComponent(reader)}` : '';
        const res = await fetch(`${base}/comments?page=${p}&limit=${PER_PAGE}&sort=${s}${who}&_t=${Date.now()}`);
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.comments)) throw new Error('Comments unavailable');
        if (request !== requestId.current) return false;
        setListStatus('ready');
        const total = data.pagination?.total || 0;
        setComments(data.comments || []);
        setPage({page: p, total, totalPages: data.pagination?.totalPages || 0});
        setCommentCount(total);
        return true;
      } catch {
        if (request === requestId.current) setListStatus('error');
        return false;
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
    // A stored name shows at once. A new one is asked for only when the reader starts a comment.
    const saved = peekDisplayName();
    if (saved) {
      setAlias(saved);
      setName(saved);
    }
  }, [load, loadSummary]);

  // The alias of a reader who starts a comment. Overlapping calls share one request.
  const ensureName = useCallback(async (): Promise<string> => {
    const n = await resolveDisplayName();
    setAlias(n);
    setName(current => current || n);
    return n;
  }, []);

  const startComment = (ev: FocusEvent<HTMLFormElement>) => {
    const field = (ev.target as unknown as HTMLInputElement).name;
    if (field === 'name' || field === 'comment') void ensureName();
  };

  // A failed load must be seen: bring its line into the window (usually it already is).
  useEffect(() => {
    if (listStatus === 'error') failureRef.current?.scrollIntoView({behavior: 'auto', block: 'nearest'});
  }, [listStatus]);

  // When Previous or Next goes disabled under the reader's focus, hand focus to the other
  // control, or to the heading when both are disabled, so it never falls back to the page.
  useEffect(() => {
    const pager = pagerRef.current;
    const focused = document.activeElement;
    if (!pager || !focused || !pager.contains(focused) || focused.getAttribute('aria-disabled') !== 'true') return;
    const other = [...pager.querySelectorAll<HTMLElement>('button')].find(b => b !== focused && b.getAttribute('aria-disabled') !== 'true');
    (other ?? headingRef.current)?.focus({preventScroll: true});
  }, [page.page, page.totalPages]);

  const changeSort = (value: Sort) => {
    if (value === sort) return;
    setSort(value);
    load(1, value);
  };

  const changePage = async (p: number) => {
    // Jump only after a good load, so a failure line stays in view by the pager.
    // Always instant: a smooth scroll would ignore reduced motion. Land on the first new comment.
    if (await load(p, sort)) (listRef.current ?? sectionRef.current)?.scrollIntoView({behavior: 'auto', block: 'start'});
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
      setError(EMPTY_COMMENT);
      textRef.current?.focus();
      return;
    }
    const custom = name.trim();
        setBusy(true);
    setError(null);
    try {
      const finalName = custom || alias || (await ensureName()) || 'Anonymous';
      const res = await fetch(`${base}/comments`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name: finalName, comment: text, clientId: getClientId()}),
      });
      if (!res.ok) {
        const failure = postError(res.status);
        setError(failure);
        if (failure.field === 'name') nameRef.current?.focus();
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
      setError(postError(null));
    } finally {
      setBusy(false);
    }
  };

  const mine = previousNamesSafe();
  const shownName = (c: Comment) => (alias && c.display_name && mine.includes(c.display_name) ? alias : c.display_name || 'Anonymous');
  const controls = showThreadControls(page.total);
  const empty = listStatus === 'ready' && !comments?.length;

  const nameStatus = error?.field === 'name' ? {type: 'error' as const, message: error.text} : undefined;
  const textStatus = error?.field === 'text' ? {type: 'error' as const, message: error.text} : undefined;
  const connectionError = error && !error.field ? error.text : '';

  return (
    <Shell>
      <section className="comments" id="comments-section" ref={sectionRef} aria-labelledby={`${id}-title`}>
        <div className="comments-head">
          <h2 className="title-section" id={`${id}-title`} ref={headingRef} tabIndex={-1}>
            Comments
            {controls && <span className="comments-count"> ({page.total})</span>}
          </h2>
          {controls && (
            <div className="comments-sort" role="group" aria-label="Sort comments">
              {SORTS.map(s => (
                <TextButton key={s.value} label={s.label} className="comments-sort-option" aria-pressed={sort === s.value} onClick={() => changeSort(s.value)} />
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

        <form className="comment-form" onSubmit={submit} onFocus={startComment} noValidate>
          <TextInput
            ref={nameRef}
            label="Name"
            placeholder="Name"
            description={alias ? `Posting as ${alias}. Change it here if you like.` : NAME_HINT}
            htmlName="name"
            autoComplete="nickname"
            value={name}
            onChange={value => setName(value.slice(0, 60))}
            status={nameStatus}
          />
          <TextArea
            ref={textRef}
            label="Comment"
            htmlName="comment"
            rows={4}
            htmlMaxLength={2000}
            placeholder="Write a comment"
            value={text}
            onChange={value => setText(value)}
            status={textStatus}
          />
          <div className="comment-form-actions">
            <Button type="submit" variant="secondary" label="Post comment" isLoading={busy} className="comment-submit" />
            <p className="form-note" role="alert" data-state={connectionError ? 'error' : undefined}>{connectionError}</p>
          </div>
        </form>

        <noscript>
          <p className="comments-nojs text-small">Comments need JavaScript.</p>
        </noscript>

        <div className="comment-list">
          {listStatus === 'loading' && !comments && <p className="comments-status text-small" role="status">Loading comments</p>}
          {comments && comments.length > 0 && (
            <ol className="comment-items" ref={listRef} aria-busy={listStatus === 'loading' || undefined}>
              {comments.map(c => {
                const word = c.user_liked ? 'Liked' : 'Like';
                return (
                  <li className="comment" key={c.id}>
                    <div className="comment-meta">
                      <span className="comment-author">{shownName(c)}</span>
                      <time className="comment-date" dateTime={c.created_at}>{timeAgo(c.created_at)}</time>
                    </div>
                    <p className="comment-text text-small">{c.content}</p>
                    <TextButton
                      label={c.like_count ? `${word} ${c.like_count}` : word}
                      className="comment-like"
                      aria-pressed={!!c.user_liked}
                      onClick={() => likeComment(c)}
                    >
                      <span className="btn-word">{word}</span>
                      {c.like_count ? ' ' : null}
                      {c.like_count ? <span className="comment-like-count">{c.like_count}</span> : null}
                    </TextButton>
                    {reactionError?.id === c.id && <p className="form-note" role="alert" data-state="error">{reactionError.text}</p>}
                  </li>
                );
              })}
            </ol>
          )}
          {listStatus === 'error' && (
            <p className="comments-status text-small" role="alert" data-state="error" ref={failureRef}>{LOAD_ERROR}</p>
          )}
        </div>

        {page.totalPages > 1 && (
          <nav className="comment-pages" aria-label="Comment pages" ref={pagerRef}>
            <Button label="Previous" variant="secondary" isDisabled={page.page <= 1} onClick={() => page.page > 1 && changePage(page.page - 1)} />
            <span className="comment-pages-label" aria-live="polite">{pageLabel(page.page, page.totalPages)}</span>
            <Button label="Next" variant="secondary" isDisabled={page.page >= page.totalPages} onClick={() => page.page < page.totalPages && changePage(page.page + 1)} />
          </nav>
        )}
      </section>
    </Shell>
  );
}

function previousNamesSafe(): string[] {
  return typeof window === 'undefined' ? [] : previousNames();
}
