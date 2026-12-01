import {useEffect, useRef, useState} from 'react';
import {Shell} from './Shell';
import {TextButton} from './TextButton';
import {toggleLike, useEngagement} from './engagement';

type Props = {slug: string; likes: number; comments?: number};

/** Applaud and Copy link, the action group of a post's end matter. */
export default function PostActions({slug, likes, comments = 0}: Props) {
  const e = useEngagement(slug, {likes, comments});
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyFailed(false);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  const error = e.likeError || (copyFailed ? 'The link was not copied. Copy it from the address bar.' : '');
  const word = e.liked ? 'Applauded' : 'Applaud';

  return (
    <Shell>
      <div className="post-actions">
        <div className="post-actions-row">
          <TextButton
            label={e.likes > 0 ? `${word} ${e.likes}` : word}
            className="post-actions-applaud"
            aria-pressed={e.liked}
            onClick={toggleLike}
          >
            <span className="btn-word">{word}</span>
            {e.likes > 0 && ' '}
            {e.likes > 0 && <span className="post-actions-count">{e.likes}</span>}
          </TextButton>
          <TextButton label={copied ? 'Copied' : 'Copy link'} className="post-actions-copy" onClick={copy} />
        </div>
        <p className="visually-hidden" role="status">{copied ? 'Link copied' : ''}</p>
        <p className="post-actions-error" role="status">{error}</p>
      </div>
    </Shell>
  );
}
