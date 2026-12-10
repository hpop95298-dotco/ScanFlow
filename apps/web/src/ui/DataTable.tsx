import { useMemo, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from 'lucide-react';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';
import { SkeletonRows } from './feedback';

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Value used for sorting; omit to make the column unsortable. */
  sortValue?: (row: T) => string | number;
  /** Numbers align to inline-end (DESIGN_SYSTEM §6.3). */
  align?: 'start' | 'end';
  /** Hidden below this breakpoint in the table layout. */
  minWidth?: 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Data grid on TanStack Table (headless). Real <table> semantics, sortable headers with
 * aria-sort, sticky header, and a card layout on small screens (`mobileCard`).
 */
export function DataTable<T extends RowData>({
  columns,
  data,
  getRowId,
  caption,
  onRowClick,
  rowHref,
  mobileCard,
  empty,
  loading,
  dense,
}: {
  columns: Column<T>[];
  data: T[];
  getRowId: (row: T) => string;
  caption: string;
  onRowClick?: (row: T) => void;
  rowHref?: (row: T) => string;
  mobileCard?: (row: T) => ReactNode;
  empty?: ReactNode;
  loading?: boolean;
  dense?: boolean;
}) {
  const { tx } = useLocale();
  const navigate = useNavigate();
  const defs = useMemo<ColumnDef<typeof features, T>[]>(
    () =>
      columns.map((col) => ({
        id: col.id,
        header: col.header,
        accessorFn: (row: T) => (col.sortValue ? col.sortValue(row) : ''),
        enableSorting: Boolean(col.sortValue),
        sortFn: 'alphanumeric',
      })) as ColumnDef<typeof features, T>[],
    [columns],
  );
  const table = useTable({ features, columns: defs, data, getRowId: (row: T) => getRowId(row) });
  const byId = new Map(columns.map((c) => [c.id, c]));
  const hide = {
    md: 'hidden md:table-cell',
    lg: 'hidden lg:table-cell',
    xl: 'hidden xl:table-cell',
  };

  if (loading) return <SkeletonRows label={tx(L('Loading', 'جارٍ التحميل'))} />;
  if (data.length === 0 && empty) return <>{empty}</>;

  const rows = table.getRowModel().rows;
  const clickable = Boolean(onRowClick || rowHref);
  const open = (row: T) => {
    if (onRowClick) onRowClick(row);
  };

  return (
    <>
      {mobileCard && (
        <ul className="divide-y divide-border md:hidden" aria-label={caption}>
          {rows.map((row) => (
            <li key={row.id}>
              {rowHref ? (
                <Link
                  to={rowHref(row.original)}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-surface-hover"
                >
                  <div className="min-w-0 flex-1">{mobileCard(row.original)}</div>
                  <ChevronRight className="flip-rtl size-4 text-text-subtle" aria-hidden="true" />
                </Link>
              ) : (
                <div
                  className={cn(
                    'flex items-center gap-3 px-4 py-3',
                    clickable && 'cursor-pointer hover:bg-surface-hover',
                  )}
                  onClick={() => open(row.original)}
                >
                  <div className="min-w-0 flex-1">{mobileCard(row.original)}</div>
                  {clickable && (
                    <ChevronRight className="flip-rtl size-4 text-text-subtle" aria-hidden="true" />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={cn('overflow-x-auto', mobileCard && 'hidden md:block')}>
        <table className="w-full border-collapse text-body-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 z-[1] bg-surface-sunken">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const col = byId.get(header.column.id)!;
                  const sorted = header.column.getIsSorted();
                  const SortIcon =
                    sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown;
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : header.column.getCanSort()
                              ? 'none'
                              : undefined
                      }
                      className={cn(
                        'h-9 border-b border-border px-3 text-caption font-medium whitespace-nowrap text-text-muted first:ps-5 last:pe-5',
                        col.align === 'end' ? 'text-end' : 'text-start',
                        col.minWidth && hide[col.minWidth],
                      )}
                    >
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-xs hover:text-text',
                            col.align === 'end' && 'flex-row-reverse',
                          )}
                        >
                          {col.header}
                          <SortIcon
                            className={cn('size-3.5', !sorted && 'opacity-40')}
                            aria-hidden="true"
                          />
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={cn(
                  'border-b border-border last:border-b-0',
                  clickable && 'cursor-pointer hover:bg-surface-hover',
                )}
                onClick={
                  clickable
                    ? () => (rowHref ? void navigate(rowHref(row.original)) : open(row.original))
                    : undefined
                }
              >
                {row.getAllCells().map((cell, index) => {
                  const col = byId.get(cell.column.id)!;
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        'px-3 align-middle text-text first:ps-5 last:pe-5',
                        dense ? 'h-10' : 'h-12',
                        col.align === 'end' ? 'tabular text-end' : 'text-start',
                        col.minWidth && hide[col.minWidth],
                        col.className,
                      )}
                    >
                      {index === 0 && rowHref ? (
                        <Link
                          to={rowHref(row.original)}
                          onClick={(event) => event.stopPropagation()}
                          className="rounded-xs hover:underline"
                        >
                          {col.cell(row.original)}
                        </Link>
                      ) : (
                        col.cell(row.original)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
