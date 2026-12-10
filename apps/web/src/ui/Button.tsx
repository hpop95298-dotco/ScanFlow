import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Slot, Tooltip } from 'radix-ui';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-soft' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary shadow-xs hover:bg-primary-hover active:bg-primary-active',
  secondary:
    'border border-border-strong bg-surface text-text shadow-xs hover:bg-surface-hover active:bg-surface-sunken',
  ghost: 'text-text-muted hover:bg-surface-hover hover:text-text active:bg-surface-sunken',
  danger: 'bg-danger text-on-primary shadow-xs hover:bg-danger-solid',
  'danger-soft': 'bg-danger-soft text-danger-soft-fg hover:bg-danger-soft/70',
  link: 'h-auto px-0 text-primary underline-offset-4 hover:underline',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-body-sm',
  md: 'h-10 gap-2 px-4 text-body',
  lg: 'h-12 gap-2 px-5 text-body-lg',
};

export function buttonClasses(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md') {
  return cn(
    'inline-flex shrink-0 select-none items-center justify-center rounded-md font-medium whitespace-nowrap',
    'transition-colors duration-[var(--sf-duration-instant)]',
    'aria-disabled:cursor-not-allowed aria-disabled:opacity-55 disabled:cursor-not-allowed disabled:opacity-55',
    sizes[size],
    variants[variant],
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconEnd?: LucideIcon;
  /** Mirror the icons in RTL (arrows, chevrons). */
  directionalIcon?: boolean;
  loading?: boolean;
  /**
   * Why the action is unavailable. The button stays focusable (aria-disabled) so keyboard and
   * screen-reader users can reach the explanation; it is shown as a tooltip and described.
   */
  disabledReason?: string;
  asChild?: boolean;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    icon: Icon,
    iconEnd: IconEnd,
    directionalIcon,
    loading,
    disabledReason,
    asChild,
    className,
    children,
    onClick,
    type = 'button',
    ...props
  },
  ref,
) {
  const reasonId = useId();
  const iconSize = size === 'sm' ? 'size-4' : 'size-[1.125rem]';
  const unavailable = Boolean(disabledReason);
  const Comp = asChild ? Slot.Root : 'button';

  const content = asChild ? (
    children
  ) : (
    <>
      {loading ? (
        <Loader2 className={cn(iconSize, 'animate-spin')} aria-hidden="true" />
      ) : (
        Icon && <Icon className={cn(iconSize, directionalIcon && 'flip-rtl')} aria-hidden="true" />
      )}
      {children}
      {IconEnd && (
        <IconEnd className={cn(iconSize, directionalIcon && 'flip-rtl')} aria-hidden="true" />
      )}
      {unavailable && (
        <span id={reasonId} className="sr-only">
          {disabledReason}
        </span>
      )}
    </>
  );

  const button = (
    <Comp
      ref={ref}
      type={asChild ? undefined : type}
      className={cn(buttonClasses(variant, size), className)}
      aria-busy={loading || undefined}
      aria-disabled={unavailable || undefined}
      aria-describedby={unavailable ? reasonId : undefined}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        if (unavailable || loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      {...props}
    >
      {content}
    </Comp>
  );

  if (!unavailable) return button;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          className="z-[90] max-w-xs animate-fade-in rounded-md bg-surface-inverse px-2.5 py-1.5 text-caption text-text-inverse shadow-md"
        >
          {disabledReason}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, 'icon' | 'iconEnd' | 'children'> {
  icon: LucideIcon;
  /** Accessible name — required for icon-only buttons. */
  label: string;
  hideTooltip?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    icon: Icon,
    label,
    size = 'md',
    variant = 'ghost',
    className,
    hideTooltip,
    directionalIcon,
    ...props
  },
  ref,
) {
  const dims = { sm: 'size-8', md: 'size-10', lg: 'size-12' }[size];
  const button = (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      aria-label={label}
      className={cn(dims, 'px-0', className)}
      {...props}
    >
      <Icon
        className={cn(size === 'sm' ? 'size-4' : 'size-5', directionalIcon && 'flip-rtl')}
        aria-hidden="true"
      />
    </Button>
  );
  if (hideTooltip || props.disabledReason) return button;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          className="z-[90] animate-fade-in rounded-md bg-surface-inverse px-2.5 py-1.5 text-caption text-text-inverse shadow-md"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});
