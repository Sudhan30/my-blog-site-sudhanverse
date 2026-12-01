import {Button, type ButtonProps} from '@astryxdesign/core/Button';

/**
 * A plain text button: the Astryx ghost variant, dressed in islands.css to match the
 * Foundation .btn-text (ink, no fill, accent text and a 2px underline on hover).
 * The label is wrapped in .btn-word, so a hover underlines the word and never a count
 * given as extra children (pass children that start with a .btn-word span).
 */
export function TextButton({label, className, children, ...props}: ButtonProps) {
  return (
    <Button {...props} label={label} variant="ghost" className={['text-btn', className].filter(Boolean).join(' ')}>
      {children ?? <span className="btn-word">{label}</span>}
    </Button>
  );
}
