import { createContext, Fragment, useContext } from 'react';
import { readings } from './kana-data.js';

export const KanaContext = createContext({ enabled: false, always: false, toggle: () => {} });

export function JP({ children }) {
  const { enabled, always } = useContext(KanaContext);
  const tokens = enabled && typeof children === 'string' && Object.hasOwn(readings, children) ? readings[children] : null;
  if (!tokens) return children;
  return tokens.map((part, index) =>
    typeof part === 'string'
      ? <Fragment key={index}>{part}</Fragment>
      : <ruby className={always ? 'kana-word kana-always' : 'kana-word'} key={index}>
          {part[0]}<rt aria-hidden="true">{part[1]}</rt>
        </ruby>,
  );
}

export function KanaToggle() {
  const { enabled, always, toggle } = useContext(KanaContext);
  if (!enabled) return null;
  return (
    <button type="button" className="kana-toggle" aria-label="ふりがなを常に表示"
      title="漢字にマウスを合わせると読み方を表示。クリックすると常に表示。" aria-pressed={always} onClick={toggle}>
      <span aria-hidden="true">あ</span>
    </button>
  );
}