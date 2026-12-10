import { useState, type ReactNode } from 'react';
import { Dialog as RDialog, DropdownMenu, Tabs as RTabs } from 'radix-ui';
import { useSearchParams } from 'react-router';
import { X, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';
import { Button } from './Button';
import { Field, TextInput, Textarea } from './form';

/* ───────────────────────── Dialog ───────────────────────── */

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  trigger,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  trigger?: ReactNode;
}) {
  const { tx } = useLocale();
  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[size];
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RDialog.Trigger asChild>{trigger}</RDialog.Trigger>}
      <RDialog.Portal>
        <RDialog.Overlay className="fixed inset-0 z-[50] animate-fade-in bg-overlay" />
        <RDialog.Content
          className={cn(
            'fixed start-1/2 top-1/2 z-[60] flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-border bg-surface-raised shadow-overlay rtl:translate-x-1/2',
            width,
          )}
        >
          <div className="flex items-start gap-4 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1">
              <RDialog.Title className="text-h2 text-text">{title}</RDialog.Title>
              {description ? (
                <RDialog.Description className="mt-1 text-body-sm text-text-muted">
                  {description}
                </RDialog.Description>
              ) : (
                <RDialog.Description className="sr-only">{title}</RDialog.Description>
              )}
            </div>
            <RDialog.Close
              aria-label={tx(L('Close', 'إغلاق'))}
              className="-me-2 -mt-1 inline-flex size-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover hover:text-text"
            >
              <X className="size-5" aria-hidden="true" />
            </RDialog.Close>
          </div>
          {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>}
          {footer && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">
              {footer}
            </div>
          )}
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

export const DialogClose = RDialog.Close;

/** Drawer sliding from the inline-end edge (details) or inline-start (navigation). */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  side = 'end',
  children,
  footer,
  width = 'max-w-md',
  hideHeader,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  side?: 'start' | 'end';
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  hideHeader?: boolean;
  className?: string;
}) {
  const { tx } = useLocale();
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      <RDialog.Portal>
        <RDialog.Overlay className="fixed inset-0 z-[40] animate-fade-in bg-overlay" />
        <RDialog.Content
          className={cn(
            'fixed inset-y-0 z-[40] flex w-full flex-col bg-surface-raised shadow-overlay',
            side === 'end'
              ? 'end-0 animate-drawer-end border-s border-border'
              : 'start-0 animate-drawer-start border-e border-border',
            width,
            className,
          )}
        >
          <div
            className={cn(
              'flex items-start gap-4 border-b border-border px-5 py-4',
              hideHeader && 'sr-only',
            )}
          >
            <div className="min-w-0 flex-1">
              <RDialog.Title className="text-h2 text-text">{title}</RDialog.Title>
              <RDialog.Description
                className={cn('mt-1 text-body-sm text-text-muted', !description && 'sr-only')}
              >
                {description ?? title}
              </RDialog.Description>
            </div>
            <RDialog.Close
              aria-label={tx(L('Close', 'إغلاق'))}
              className="-me-2 inline-flex size-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover hover:text-text"
            >
              <X className="size-5" aria-hidden="true" />
            </RDialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && (
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">{footer}</div>
          )}
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

/**
 * Destructive confirmation: states the consequence, can require a reason and typed confirmation.
 * `onConfirm` receives the reason. Callers must not report success unless the server confirms.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  consequence,
  confirmLabel,
  typeToConfirm,
  requireReason,
  onConfirm,
  disabledReason,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  consequence: ReactNode;
  confirmLabel: string;
  typeToConfirm?: string;
  requireReason?: boolean;
  onConfirm: (reason: string) => void;
  disabledReason?: string;
}) {
  const { tx } = useLocale();
  const [typed, setTyped] = useState('');
  const [reason, setReason] = useState('');
  const reasonOk = !requireReason || reason.trim().length >= 10;
  const typedOk = !typeToConfirm || typed === typeToConfirm;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setTyped('');
          setReason('');
        }
        onOpenChange(next);
      }}
      title={title}
      size="sm"
      footer={
        <>
          <DialogClose asChild>
            <Button>{tx(L('Cancel', 'إلغاء'))}</Button>
          </DialogClose>
          <Button
            variant="danger"
            disabled={!reasonOk || !typedOk}
            disabledReason={disabledReason}
            onClick={() => onConfirm(reason.trim())}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-body-sm text-text-muted">
        <div>{consequence}</div>
        {requireReason && (
          <Field
            label={tx(L('Reason', 'السبب'))}
            required
            hint={tx(
              L(
                'At least 10 characters. Recorded in the audit log.',
                '10 أحرف على الأقل. يُسجَّل في سجل التدقيق.',
              ),
            )}
          >
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        )}
        {typeToConfirm && (
          <Field
            label={tx(L(`Type “${typeToConfirm}” to confirm`, `اكتب «${typeToConfirm}» للتأكيد`))}
          >
            <TextInput
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              dir="ltr"
              autoComplete="off"
            />
          </Field>
        )}
      </div>
    </Dialog>
  );
}

/* ───────────────────────── Menu ───────────────────────── */

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect?: () => void;
  danger?: boolean;
  disabled?: boolean;
  hint?: string;
}

export function Menu({
  trigger,
  items,
  align = 'end',
  label,
}: {
  trigger: ReactNode;
  items: (MenuItem | 'separator')[];
  align?: 'start' | 'end';
  label?: string;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={6}
          aria-label={label}
          className="z-[70] min-w-52 animate-scale-in rounded-lg border border-border bg-surface-raised p-1 shadow-lg"
        >
          {items.map((item, index) =>
            item === 'separator' ? (
              <DropdownMenu.Separator key={`sep-${index}`} className="my-1 h-px bg-border" />
            ) : (
              <DropdownMenu.Item
                key={item.label}
                disabled={item.disabled}
                onSelect={item.onSelect}
                className={cn(
                  'flex cursor-default items-center gap-2.5 rounded-md px-2.5 py-2 text-body-sm outline-none select-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-hover',
                  item.danger ? 'text-danger' : 'text-text',
                )}
              >
                {item.icon && <item.icon className="size-4 shrink-0" aria-hidden="true" />}
                <span className="flex-1">{item.label}</span>
                {item.hint && <span className="text-caption text-text-subtle">{item.hint}</span>}
              </DropdownMenu.Item>
            ),
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/* ───────────────────────── Tabs ───────────────────────── */

export interface TabDef {
  value: string;
  label: string;
  count?: number;
  icon?: LucideIcon;
  content: ReactNode;
}

/** Line tabs synced to `?tab=` so tabs are linkable and back-button safe. */
export function Tabs({
  tabs,
  param = 'tab',
  label,
}: {
  tabs: TabDef[];
  param?: string;
  label: string;
}) {
  const [params, setParams] = useSearchParams();
  const current = tabs.some((t) => t.value === params.get(param))
    ? params.get(param)!
    : tabs[0]!.value;
  return (
    <RTabs.Root
      value={current}
      onValueChange={(value) => {
        const next = new URLSearchParams(params);
        if (value === tabs[0]!.value) next.delete(param);
        else next.set(param, value);
        setParams(next, { replace: true });
      }}
    >
      <RTabs.List aria-label={label} className="flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map(({ value, label: tabLabel, count, icon: Icon }) => (
          <RTabs.Trigger
            key={value}
            value={value}
            className="-mb-px inline-flex h-10 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-body-sm font-medium text-text-muted whitespace-nowrap hover:text-text data-[state=active]:border-primary data-[state=active]:text-text"
          >
            {Icon && <Icon className="size-4" aria-hidden="true" />}
            {tabLabel}
            {count !== undefined && (
              <span className="tabular rounded-full bg-surface-sunken px-1.5 text-caption text-text-muted">
                {count}
              </span>
            )}
          </RTabs.Trigger>
        ))}
      </RTabs.List>
      {tabs.map(({ value, content }) => (
        <RTabs.Content key={value} value={value} className="pt-5 focus-visible:outline-none">
          {content}
        </RTabs.Content>
      ))}
    </RTabs.Root>
  );
}
