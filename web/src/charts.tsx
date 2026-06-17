import { useEffect, useRef } from 'react';
import {
  Chart, BarController, BarElement, LineController, LineElement, PointElement,
  CategoryScale, LinearScale, Filler, Tooltip,
} from 'chart.js';
import { cssVar } from './components';

Chart.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Filler, Tooltip);

function useThemeChart(make: (cv: HTMLCanvasElement) => Chart, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    let chart = make(ref.current);
    const obs = new MutationObserver(() => { chart.destroy(); if (ref.current) chart = make(ref.current); });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { obs.disconnect(); chart.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** Per-course completed vs in-progress — horizontal stacked bar. */
export function CourseStackedBar({ rows }: { rows: { title: string; completed: number; inProgress: number }[] }) {
  const ref = useThemeChart((cv) => new Chart(cv, {
    type: 'bar',
    data: {
      labels: rows.map((r) => r.title),
      datasets: [
        { label: 'Completed', data: rows.map((r) => r.completed), backgroundColor: cssVar('--done'), borderRadius: 5, barThickness: 16, stack: 's' },
        { label: 'In progress', data: rows.map((r) => r.inProgress), backgroundColor: cssVar('--brand'), borderRadius: 5, barThickness: 16, stack: 's' },
      ],
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: cssVar('--ink'), titleColor: cssVar('--bg'), bodyColor: cssVar('--bg'), padding: 10, cornerRadius: 8 } },
      scales: { x: { stacked: true, grid: { color: cssVar('--line') }, ticks: { color: cssVar('--ink-2'), precision: 0 }, beginAtZero: true }, y: { stacked: true, grid: { display: false }, ticks: { color: cssVar('--ink-2'), font: { size: 11 } } } },
    },
  }), [JSON.stringify(rows)]);
  return <div className="chart"><canvas ref={ref} /></div>;
}

/** Completions over time — area line. */
export function CompletionsLine({ points }: { points: { label: string; count: number }[] }) {
  const ref = useThemeChart((cv) => {
    const ctx = cv.getContext('2d')!;
    const brand = cssVar('--brand');
    const grad = ctx.createLinearGradient(0, 0, 0, 220);
    grad.addColorStop(0, brand + '55');
    grad.addColorStop(1, brand + '00');
    return new Chart(cv, {
      type: 'line',
      data: { labels: points.map((p) => p.label), datasets: [{ data: points.map((p) => p.count), borderColor: brand, backgroundColor: grad, borderWidth: 2.5, fill: true, tension: 0.4, pointRadius: 3, pointBackgroundColor: brand }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: cssVar('--ink'), titleColor: cssVar('--bg'), bodyColor: cssVar('--bg'), padding: 10, cornerRadius: 8 } },
        scales: { x: { grid: { display: false }, ticks: { color: cssVar('--ink-2'), font: { size: 11 } } }, y: { grid: { color: cssVar('--line') }, ticks: { color: cssVar('--ink-2'), precision: 0 }, beginAtZero: true } },
      },
    });
  }, [JSON.stringify(points)]);
  return <div className="chart"><canvas ref={ref} /></div>;
}
