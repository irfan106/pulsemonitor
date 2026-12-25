import { CHART_COLORS } from '../constants/metrics';

// Inline Chart.js plugins. The crosshair reads chart.$hoverIndex, which the Metrics page sets on
// every chart at once so they all point at the same moment.

export const crosshairPlugin = {
  id: 'crosshair',
  afterDatasetsDraw(chart) {
    const index = chart.$hoverIndex;
    if (index === null || index === undefined) return;
    const { ctx, chartArea, scales } = chart;
    const x = scales.x.getPixelForValue(index);

    ctx.save();
    ctx.strokeStyle = CHART_COLORS.muted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.stroke();

    chart.data.datasets.forEach((dataset, i) => {
      if (!chart.isDatasetVisible(i)) return;
      const value = dataset.data[index];
      if (!Number.isFinite(value)) return;
      ctx.beginPath();
      ctx.arc(x, scales.y.getPixelForValue(value), 4, 0, Math.PI * 2);
      ctx.fillStyle = dataset.borderColor;
      ctx.strokeStyle = CHART_COLORS.surface;
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  },
};

// Finds the spot along a threshold line where its label is furthest from any series.
const getLabelLeft = (chart, y, width) => {
  const { chartArea, scales, data } = chart;
  const visible = data.datasets.filter((_, i) => chart.isDatasetVisible(i));
  let best = { left: chartArea.left, clearance: -1 };
  for (let left = chartArea.left; left + width <= chartArea.right; left += 24) {
    let clearance = Infinity;
    const from = Math.max(0, scales.x.getValueForPixel(left) - 1);
    const to = scales.x.getValueForPixel(left + width) + 1;
    visible.forEach((dataset) => {
      dataset.data.slice(from, to + 1).forEach((value) => {
        clearance = Math.min(clearance, Math.abs(scales.y.getPixelForValue(value) - y));
      });
    });
    if (clearance >= 14) return left;
    if (clearance > best.clearance) best = { left, clearance };
  }
  return best.left;
};

// options: { thresholds: [{ value, label, color }], incidentIndexes: number[] }
export const alertMarksPlugin = {
  id: 'alertMarks',
  // Behind the data, so a label never hides part of a line.
  beforeDatasetsDraw(chart, _args, { thresholds = [] }) {
    const { ctx, chartArea, scales } = chart;
    ctx.save();
    ctx.font = `600 11px ${chart.options.font.family}`;
    ctx.textBaseline = 'middle';

    thresholds.forEach(({ value, label, color }) => {
      if (value < scales.y.min || value > scales.y.max) return;
      const y = scales.y.getPixelForValue(value);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chartArea.left, y);
      ctx.lineTo(chartArea.right, y);
      ctx.stroke();

      // The label sits on the line, on a white backing that breaks the line and grid.
      ctx.fillStyle = CHART_COLORS.surface;
      const width = ctx.measureText(label).width + 12;
      const left = getLabelLeft(chart, y, width);
      ctx.fillRect(left, y - 8, width, 16);
      ctx.fillStyle = color;
      ctx.fillText(label, left + 6, y);
    });
    ctx.restore();
  },
  afterDatasetsDraw(chart, _args, { incidentIndexes = [] }) {
    const { ctx, chartArea, scales } = chart;
    ctx.save();
    incidentIndexes.forEach((index) => {
      const x = scales.x.getPixelForValue(index);
      const base = chartArea.bottom;
      ctx.fillStyle = CHART_COLORS.incident;
      ctx.strokeStyle = CHART_COLORS.surface;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, base - 11);
      ctx.lineTo(x + 6, base);
      ctx.lineTo(x - 6, base);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    });
    ctx.restore();
  },
};
