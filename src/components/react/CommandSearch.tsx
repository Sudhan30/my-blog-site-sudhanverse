import {markScrollbar, rememberFocus} from './client';
import {useEffect, useId, useMemo, useRef, useState, type KeyboardEvent} from 'react';
import {Dialog} from '@astryxdesign/core/Dialog';
import {Shell} from './Shell';
import {TextButton} from './TextButton';
import {displayText} from '../../lib/punctuation';
import {
  highlightParts,
  isApplePlatform,
  resultsAnnouncement,
  searchResults,
  searchTerms,
  type SearchEntry,
} from './search';

export type {SearchEntry};

const SearchIcon = ({size}: {size: number}) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

/**
 * Search trigger and dialog. One frame: the dialog is anchored 12vh from the top so it
 * never jumps as results change. Any element with data-open-search opens it; such an
 * element ships with the hidden attribute and is revealed here once scripts run.
 */
export default function CommandSearch({items}: {items: SearchEntry[]}) {
  // The dialog mounts on first use. `open` drives showModal and close.
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  // The server render says "Ctrl K"; Apple platforms switch to the Command key after hydration.
  const [apple, setApple] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef<() => void>(() => {});
  const openRef = useRef(false);
  const listId = `${useId()}-results`;
  const optionId = (index: number) => `${listId}-option-${index}`;

  // The scrollbar is measured before the dialog opens, so the page keeps its width.
  const show = () => {
    markScrollbar();
    restoreFocus.current = rememberFocus();
    setMounted(true);
    setOpen(true);
  };

  useEffect(() => {
    setApple(isApplePlatform());
    // Reveal every opener that ships hidden; it does nothing without this script.
    document.querySelectorAll('[data-open-search]').forEach(el => el.removeAttribute('hidden'));

    const onClick = (event: globalThis.MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest('[data-open-search]')) {
        event.preventDefault();
        show();
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        markScrollbar();
        if (!openRef.current) restoreFocus.current = rememberFocus();
        setMounted(true);
        setOpen(prev => !prev);
      }
    };
    document.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Each opening starts at the top of an empty search.
  useEffect(() => {
    if (open) setActiveIndex(0);
    else {
      setQuery('');
      if (openRef.current) restoreFocus.current();
    }
    openRef.current = open;
  }, [open]);

  const results = useMemo(() => searchResults(items, query), [items, query]);
  const terms = useMemo(() => searchTerms(query), [query]);
  const active = results.length ? Math.min(activeIndex, results.length - 1) : -1;

  useEffect(() => {
    if (open && active >= 0) document.getElementById(optionId(active))?.scrollIntoView({block: 'nearest'});
  }, [active, open]);

  const close = () => setOpen(false);

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((active + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((active - 1 + results.length) % results.length);
    } else if (event.key === 'Home' && event.ctrlKey) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && event.ctrlKey) {
      event.preventDefault();
      setActiveIndex(results.length - 1);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      document.getElementById(optionId(active))?.click();
    }
  };

  const hint = apple ? '⌘K' : 'Ctrl K';

  return (
    <Shell>
      <button type="button" className="cmd-trigger" onClick={show} title="Search" aria-haspopup="dialog">
        <SearchIcon size={16} />
        <span className="cmd-trigger-label">Search</span>
        <kbd className="kbd-hint" aria-hidden="true">{hint}</kbd>
      </button>

      {mounted && (
        <Dialog
          isOpen={open}
          onOpenChange={setOpen}
          purpose="info"
          width={580}
          maxHeight="calc(100dvh - 12vh - 16px)"
          position={{top: '12vh'}}
          padding={0}
          aria-label="Search"
          className="cmd-dialog"
        >
          <div className="cmd-input-row">
            <span className="cmd-search-icon"><SearchIcon size={18} /></span>
            <input
              ref={inputRef}
              data-autofocus=""
              type="text"
              className="cmd-input"
              role="combobox"
              aria-label="Search posts"
              aria-expanded={results.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? optionId(active) : undefined}
              placeholder="Search posts"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              value={query}
              onChange={event => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={onInputKeyDown}
            />
            <TextButton label="Close" className="cmd-close" onClick={close} />
          </div>

          <div id={listId} className="cmd-list" role="listbox" aria-label="Search results">
            {results.map((item, index) => (
              <a
                key={item.key}
                id={optionId(index)}
                href={item.href}
                role="option"
                aria-selected={index === active}
                className={`cmd-item${index === active ? ' is-active' : ''}`}
                tabIndex={-1}
                {...(item.external ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
                onMouseMove={() => index !== active && setActiveIndex(index)}
                onClick={close}
              >
                <span className="cmd-item-title">
                  {highlightParts(displayText(item.title), terms.map(displayText).concat(terms)).map((part, i) =>
                    part.hit ? <mark key={i} className="cmd-mark">{part.text}</mark> : <span key={i}>{part.text}</span>,
                  )}
                </span>
                <span className="cmd-item-meta">
                  {item.meta}
                  {item.external && <span className="visually-hidden">, opens in a new tab</span>}
                </span>
              </a>
            ))}
          </div>
          {results.length === 0 && <p className="cmd-empty">No posts match.</p>}

          <p className="visually-hidden" role="status" data-search-status="">{resultsAnnouncement(results.length, query)}</p>

          <p className="cmd-hints">
            <span><kbd className="kbd-hint">Up</kbd> <kbd className="kbd-hint">Down</kbd> to move</span>
            <span><kbd className="kbd-hint">Enter</kbd> to open</span>
            <span><kbd className="kbd-hint">Esc</kbd> to close</span>
          </p>
        </Dialog>
      )}
    </Shell>
  );
}
