import { Check } from 'lucide-react';
import { cn } from '@web/lib/utils';

type OptionCardProps = {
  name: string;
  value: string;
  checked: boolean;
  onSelect: (value: string) => void;
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: string }>;
  meta?: string;
  size?: 'default' | 'large';
  className?: string;
};

export function OptionCard({
  name,
  value,
  checked,
  onSelect,
  title,
  description,
  icon: Icon,
  meta,
  size = 'default',
  className,
}: OptionCardProps) {
  const isLarge = size === 'large';

  return (
    <label
      className={cn(
        'group relative flex cursor-pointer flex-col rounded-xl border border-border bg-background transition-colors',
        'hover:border-muted-foreground/40 hover:bg-muted/40',
        'has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
        checked &&
          'border-primary bg-muted/60 ring-1 ring-primary hover:border-primary hover:bg-muted/60',
        isLarge ? 'gap-6 p-6 md:p-8' : 'gap-4 p-5',
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="sr-only"
      />

      <div className="flex items-start justify-between gap-4">
        {Icon ? (
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-lg border border-border transition-colors',
              checked
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-muted text-foreground',
              isLarge ? 'size-12' : 'size-9',
            )}
          >
            <Icon className={isLarge ? 'size-6' : 'size-4'} aria-hidden="true" />
          </span>
        ) : meta ? (
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            {meta}
          </span>
        ) : (
          <span />
        )}

        <span
          aria-hidden="true"
          className={cn(
            'flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
            checked
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-background',
          )}
        >
          {checked && <Check className="size-3" strokeWidth={3} />}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {Icon && meta && (
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            {meta}
          </span>
        )}
        <span className={cn('font-medium tracking-tight', isLarge ? 'text-lg' : 'text-sm')}>
          {title}
        </span>
        {description && (
          <span
            className={cn('leading-relaxed text-muted-foreground', isLarge ? 'text-sm' : 'text-xs')}
          >
            {description}
          </span>
        )}
      </div>
    </label>
  );
}
