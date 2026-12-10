import { useEffect, useRef, useState } from 'react';
import { Table2, BarChart3 } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatNumber } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import { SampleTag } from '../display';

export interface ChartSeries {
  name: string;
  data: number[];
  /** CSS variable name without `--`, e.g. `sf-chart-1`, `sf-success-solid`. */
  color: string;
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || 'gray';
}

/**
 * ECharts wrapper (DESIGN_SYSTEM §10): token colours, locale number formatting, time axes in
 * reading direction, a screen-reader summary and a data-table alternative. ECharts loads lazily
 * and is skipped where layout APIs are unavailable (tests); the table always works.
 */
export function Chart({
  type,
  categories,
  series,
  summary,
  unit,
  horizontal,
  stacked,
  height = 240,
  sample,
  title,
}: {
  type: 'bar' | 'line';
  categories: string[];
  series: ChartSeries[];
  summary: string;
  unit?: string;
  horizontal?: boolean;
  stacked?: boolean;
  height?: number;
  sample?: boolean;
  title: string;
}) {
  const { locale, dir, tx } = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const [asTable, setAsTable] = useState(false);
  const [theme, setTheme] = useState(0);

  // Re-render the chart when the theme attribute changes.
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme((n) => n + 1));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (asTable || !ref.current || typeof ResizeObserver === 'undefined') return;
    let disposed = false;
    let chart:
      { dispose: () => void; resize: () => void; setOption: (o: unknown) => void } | undefined;
    let observer: ResizeObserver | undefined;
    void import('./echarts').then(({ echarts }) => {
      if (disposed || !ref.current) return;
      chart = echarts.init(ref.current, undefined, { renderer: 'svg', locale: 'EN' });
      const text = cssVar('sf-text-muted');
      const grid = cssVar('sf-border');
      const fmt = (v: number) =>
        formatNumber(v, locale, { notation: v >= 10000 ? 'compact' : 'standard' });
      const rtl = dir === 'rtl';
      const categoryAxis = {
        type: 'category' as const,
        data: categories,
        inverse: horizontal ? true : rtl,
        axisLine: { lineStyle: { color: grid } },
        axisTick: { show: false },
        axisLabel: { color: text, fontFamily: 'inherit', fontSize: 11 },
      };
      const valueAxis = {
        type: 'value' as const,
        position: horizontal ? undefined : rtl ? ('right' as const) : ('left' as const),
        inverse: horizontal ? rtl : false,
        splitLine: { lineStyle: { color: grid, type: 'dashed' as const } },
        axisLabel: { color: text, fontSize: 11, formatter: fmt },
      };
      chart.setOption({
        aria: { enabled: true, label: { description: summary } },
        animationDuration: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? 0
          : 300,
        textStyle: { fontFamily: getComputedStyle(document.body).fontFamily },
        grid: {
          top: series.length > 1 ? 36 : 12,
          bottom: 8,
          left: 8,
          right: 8,
          containLabel: true,
        },
        legend:
          series.length > 1
            ? {
                top: 0,
                [rtl ? 'right' : 'left']: 0,
                icon: 'roundRect',
                itemWidth: 10,
                itemHeight: 10,
                textStyle: { color: text, fontSize: 12 },
              }
            : undefined,
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: type === 'bar' ? 'shadow' : 'line' },
          backgroundColor: cssVar('sf-surface-raised'),
          borderColor: grid,
          textStyle: { color: cssVar('sf-text'), fontSize: 12 },
          valueFormatter: (v: number) => `${formatNumber(v, locale)}${unit ? ` ${unit}` : ''}`,
        },
        xAxis: horizontal ? valueAxis : categoryAxis,
        yAxis: horizontal ? categoryAxis : valueAxis,
        series: series.map((s) => ({
          name: s.name,
          type,
          data: s.data,
          stack: stacked ? 'total' : undefined,
          smooth: false,
          showSymbol: type === 'line' ? false : undefined,
          lineStyle: type === 'line' ? { width: 2 } : undefined,
          barMaxWidth: 28,
          itemStyle: {
            color: cssVar(s.color),
            borderRadius: stacked ? 0 : horizontal ? [0, 3, 3, 0] : [3, 3, 0, 0],
          },
          emphasis: { focus: 'series' },
        })),
      });
      observer = new ResizeObserver(() => chart?.resize());
      observer.observe(ref.current);
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      chart?.dispose();
    };
  }, [asTable, categories, series, summary, unit, horizontal, stacked, type, locale, dir, theme]);

  return (
    <figure className="space-y-2">
      <div className="flex items-center justify-end gap-2">
        {sample && <SampleTag />}
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          aria-pressed={asTable}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-caption text-text-muted hover:bg-surface-hover hover:text-text"
        >
          {asTable ? (
            <BarChart3 className="size-3.5" aria-hidden="true" />
          ) : (
            <Table2 className="size-3.5" aria-hidden="true" />
          )}
          {asTable ? tx(L('View as chart', 'عرض كمخطط')) : tx(L('View as table', 'عرض كجدول'))}
        </button>
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
      {asTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-border text-caption text-text-muted">
                <th scope="col" className="py-2 text-start font-medium">
                  {tx(L('Category', 'الفئة'))}
                </th>
                {series.map((s) => (
                  <th key={s.name} scope="col" className="py-2 text-end font-medium">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((c, i) => (
                <tr key={c} className="border-b border-border last:border-0">
                  <th scope="row" className="py-2 text-start font-normal">
                    {c}
                  </th>
                  {series.map((s) => (
                    <td key={s.name} className="tabular py-2 text-end">
                      {formatNumber(s.data[i] ?? 0, locale)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className={cn('w-full')} style={{ height }} aria-hidden="true" />
      )}
    </figure>
  );
}
