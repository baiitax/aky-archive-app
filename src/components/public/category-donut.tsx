'use client';

import { EChartsBox } from '@/components/charts/echarts-box';

export function ProjectCategoryDonut({ data }: { data: { category: string; count: number }[] }) {
  // Exact option structure from legacy `project-tracker.php` inline script!
  const chartData = data.map((item) => ({ name: item.category, value: item.count }));
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)',
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      data: chartData.map((item) => item.name),
    },
    series: [
      {
        name: 'Projects',
        type: 'pie',
        radius: ['50%', '70%'],
        avoidLabelOverlap: false,
        label: { show: false, position: 'center' },
        emphasis: { label: { show: true, fontSize: '20', fontWeight: 'bold' } },
        labelLine: { show: false },
        data: chartData,
      },
    ],
  };

  return <EChartsBox id="categoryChart" option={option} height={400} />;
}
