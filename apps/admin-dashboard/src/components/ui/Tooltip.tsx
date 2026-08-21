import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
  containerClassName?: string;
}

export function Tooltip({
  content,
  children,
  position = 'top',
  className,
  containerClassName,
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      if (position === 'right') {
        setCoords({
          top: rect.top + rect.height / 2,
          left: rect.right + 10,
        });
      } else if (position === 'left') {
        setCoords({
          top: rect.top + rect.height / 2,
          left: rect.left - 10,
        });
      } else if (position === 'bottom') {
        setCoords({
          top: rect.bottom + 8,
          left: rect.left + rect.width / 2,
        });
      } else {
        setCoords({
          top: rect.top - 8,
          left: rect.left + rect.width / 2,
        });
      }
    }
    setIsVisible(true);
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
  };

  const transformMap = {
    top: '-translate-x-1/2 -translate-y-full',
    bottom: '-translate-x-1/2',
    left: '-translate-x-full -translate-y-1/2',
    right: '-translate-y-1/2',
  };

  return (
    <div
      ref={triggerRef}
      className={cn('relative', containerClassName || 'inline-flex items-center')}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleMouseEnter}
      onBlur={handleMouseLeave}
      title={typeof content === 'string' ? content : undefined}
    >
      {children}
      {isVisible &&
        content &&
        coords &&
        createPortal(
          <div
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            className={cn(
              'fixed z-[9999] px-2.5 py-1.5 text-xs font-semibold text-foreground bg-popover/95 backdrop-blur-md border border-border rounded-lg shadow-2xl whitespace-nowrap pointer-events-none transition-all animate-in fade-in zoom-in-95 duration-100 flex items-center gap-1.5',
              transformMap[position],
              className
            )}
          >
            {content}
          </div>,
          document.body
        )}
    </div>
  );
}
