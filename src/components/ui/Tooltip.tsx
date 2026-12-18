import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  content: string;
  position?: 'top' | 'bottom';
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  position = 'top',
  children
}) => {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const bubbleRef = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!visible || !wrapperRef.current) return;

    const rect = wrapperRef.current.getBoundingClientRect();
    const bubbleWidth = bubbleRef.current?.offsetWidth ?? 180;
    const bubbleHeight = bubbleRef.current?.offsetHeight ?? 30;
    const padding = 10;

    let left = rect.left + rect.width / 2 - bubbleWidth / 2;
    left = Math.max(padding, Math.min(left, window.innerWidth - bubbleWidth - padding));

    let top = position === 'bottom'
      ? rect.bottom + 8
      : rect.top - bubbleHeight - 8;

    if (top < padding) {
      top = rect.bottom + 8;
    } else if (top + bubbleHeight > window.innerHeight - padding) {
      top = rect.top - bubbleHeight - 8;
    }

    setCoords({ top, left });
  }, [visible, position, content]);

  if (!content) return <>{children}</>;

  return (
    <span
      ref={wrapperRef}
      className="themed-tooltip-wrapper"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => {
        setVisible(false);
        setCoords(null);
      }}
      onFocus={() => setVisible(true)}
      onBlur={() => {
        setVisible(false);
        setCoords(null);
      }}
    >
      {children}
      {visible && typeof document !== 'undefined' && createPortal(
        <span
          ref={bubbleRef}
          role="tooltip"
          className="themed-tooltip-bubble"
          style={coords ? { top: `${coords.top}px`, left: `${coords.left}px`, opacity: 1 } : { top: '-9999px', left: '-9999px', opacity: 0 }}
        >
          {content}
        </span>,
        document.body
      )}
    </span>
  );
};
