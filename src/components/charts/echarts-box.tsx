'use client';

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

export interface ChartEventParam {
  name?: string;
  value?: unknown;
  data?: unknown;
  [key: string]: unknown;
}

/**
 * Client canvas ECharts wrapper.
 * Supports optional `onEvents` for cross-filtering (e.g. click status pie slice or ministry bar).
 */
export function EChartsBox({
  option,
  height = 350,
  className,
  id,
  emptyMessage,
  truncateLabelsLength,
  onEvents,
  style,
}: {
  option: Record<string, unknown>;
  height?: number | string;
  className?: string;
  id?: string;
  emptyMessage?: string;
  truncateLabelsLength?: number;
  onEvents?: Record<string, (params: ChartEventParam) => void>;
  style?: React.CSSProperties;
}) {
  const domRef = useRef<HTMLDivElement | null>(null);
  const handlersRef = useRef<Record<string, (params: ChartEventParam) => void> | undefined>(onEvents);
  useEffect(() => {
    handlersRef.current = onEvents;
  }, [onEvents]);
  const handlerKeys = Object.keys(onEvents ?? {}).join(',');
  const optionKey = JSON.stringify(option) + `|${emptyMessage ?? ''}|${truncateLabelsLength ?? ''}|${handlerKeys}`;

  useEffect(() => {
    const el = domRef.current;
    if (!el) return;
    if (emptyMessage) {
      el.textContent = '';
      const div = document.createElement('div');
      div.className = 'flex h-full items-center justify-center text-sm text-muted';
      div.textContent = emptyMessage;
      el.appendChild(div);
      return () => {
        el.textContent = '';
      };
    }

    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    const opt: Record<string, unknown> = { ...option };

    if (truncateLabelsLength && truncateLabelsLength > 0) {
      const yAxis = (opt.yAxis ?? {}) as Record<string, unknown>;
      const axisLabel = { ...((yAxis.axisLabel as Record<string, unknown> | undefined) ?? {}) };
      axisLabel.formatter = (value: unknown) => {
        const str = String(value ?? '');
        return str.length > truncateLabelsLength ? `${str.slice(0, truncateLabelsLength)}...` : str;
      };
      yAxis.axisLabel = axisLabel;
      opt.yAxis = yAxis;
    }

    chart.setOption(opt);
    const registered: [string, (p: unknown) => void][] = [];
    for (const [eventName, fn] of Object.entries(onEvents ?? {})) {
      const wrapped = (p: unknown) => {
        const current = handlersRef.current?.[eventName] ?? fn;
        current(p as ChartEventParam);
      };
      chart.on(eventName, wrapped);
      registered.push([eventName, wrapped]);
    }

    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      for (const [ev, fn] of registered) chart.off(ev, fn);
      chart.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionKey]);

  return <div id={id} ref={domRef} className={className} style={{ height: typeof height === 'number' ? `${height}px` : height, ...style }} />;
}
