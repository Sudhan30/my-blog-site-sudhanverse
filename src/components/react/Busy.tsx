import type {ReactNode} from 'react';

/**
 * A button label that keeps its width while loading: the label stays in the layout
 * (hidden) and a small drawn spinner sits over it.
 */
export function BusyLabel({busy, children}: {busy: boolean; children: ReactNode}) {
  return (
    <>
      <span className={busy ? 'feedback-busy-label is-busy' : 'feedback-busy-label'}>{children}</span>
      {busy && (
        <svg className="feedback-spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true" focusable="false">
          <path d="M12 3a9 9 0 1 0 9 9" />
        </svg>
      )}
    </>
  );
}
