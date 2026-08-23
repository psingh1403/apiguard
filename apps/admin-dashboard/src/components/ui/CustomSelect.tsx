import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

export interface CustomSelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: string;
  id?: string;
}

export function CustomSelect<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = 'Select an option...',
  disabled = false,
  className,
  error,
  id,
}: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      if (spaceBelow < 230 && spaceAbove > spaceBelow) {
        setPlacement('top');
      } else {
        setPlacement('bottom');
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  const handleSelect = (val: T) => {
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div className={cn('relative w-full select-none', className)} ref={containerRef} id={id}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={cn(
          'flex items-center justify-between w-full px-3 py-2 text-xs rounded-lg border bg-card text-foreground transition-all cursor-pointer font-sans text-left shadow-xs focus:outline-hidden focus:ring-2 focus:ring-primary/40',
          error ? 'border-rose-500 focus:ring-rose-500/30' : 'border-input hover:border-border/80',
          disabled && 'opacity-50 cursor-not-allowed',
          isOpen && 'ring-2 ring-primary/40 border-primary'
        )}
      >
        <div className="flex items-center gap-2 truncate min-w-0">
          {selectedOption?.icon}
          <div className="truncate">
            <span className="font-medium text-foreground">
              {selectedOption ? selectedOption.label : <span className="text-muted-foreground">{placeholder}</span>}
            </span>
            {selectedOption?.description && (
              <span className="text-[11px] text-muted-foreground ml-1.5 font-normal">
                — {selectedOption.description}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {selectedOption?.badge}
          <ChevronDown
            className={cn(
              'w-4 h-4 text-muted-foreground transition-transform duration-200',
              isOpen && 'rotate-180 text-primary'
            )}
          />
        </div>
      </button>

      {isOpen && (
        <div
          className={cn(
            'absolute left-0 right-0 z-50 rounded-xl border border-border bg-card shadow-2xl p-1.5 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-150 space-y-1',
            placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          )}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelect(opt.value)}
                className={cn(
                  'flex items-center justify-between w-full px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left',
                  isSelected ? 'bg-primary/15 text-primary font-semibold' : 'text-foreground hover:bg-muted/70'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {opt.icon}
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="text-[10px] text-muted-foreground font-normal truncate">
                        {opt.description}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-2">
                  {opt.badge}
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {error && <p className="text-xs text-rose-500 font-medium mt-1">{error}</p>}
    </div>
  );
}
