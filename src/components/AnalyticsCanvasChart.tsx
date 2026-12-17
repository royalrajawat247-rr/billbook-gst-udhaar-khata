import React, { useEffect, useRef } from 'react';
import { AnalyticsSummary } from '../utils/analytics';
import { formatINR } from '../utils/billing';
import { Language } from '../types';

interface AnalyticsCanvasChartProps {
  summary: AnalyticsSummary;
  lang: Language;
}

export const AnalyticsCanvasChart: React.FC<AnalyticsCanvasChartProps> = ({ summary, lang }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isHi = lang === 'hi';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = canvas.parentElement?.clientWidth || 340;
    const height = 180;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const data = summary.dataPoints;
    if (data.length === 0) return;

    // Find Max Value for scaling
    let maxVal = 100;
    for (const d of data) {
      if (d.sales > maxVal) maxVal = d.sales;
      if (d.creditGiven > maxVal) maxVal = d.creditGiven;
      if (d.cashReceived > maxVal) maxVal = d.cashReceived;
    }
    maxVal = Math.ceil(maxVal * 1.15);

    const padLeft = 32;
    const padRight = 12;
    const padTop = 18;
    const padBottom = 26;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    // Draw Grid Lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    const gridRows = 3;
    for (let r = 0; r <= gridRows; r++) {
      const y = padTop + (chartH / gridRows) * r;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      const labelVal = Math.round(maxVal - (maxVal / gridRows) * r);
      ctx.fillStyle = 'rgba(161, 161, 170, 0.7)';
      ctx.font = '9px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}k` : `${labelVal}`, padLeft - 4, y);
    }

    const stepX = chartW / Math.max(1, data.length - 1);

    // Helper to draw smooth series
    const drawSeries = (
      getData: (d: (typeof data)[0]) => number,
      strokeColor: string,
      fillColor?: string | CanvasGradient
    ) => {
      ctx.beginPath();
      const points: Array<{ x: number; y: number }> = [];

      for (let i = 0; i < data.length; i++) {
        const val = getData(data[i]);
        const x = padLeft + i * stepX;
        const y = padTop + chartH - (val / maxVal) * chartH;
        points.push({ x, y });
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Optional gradient fill below line
      if (fillColor) {
        ctx.lineTo(padLeft + (data.length - 1) * stepX, padTop + chartH);
        ctx.lineTo(padLeft, padTop + chartH);
        ctx.closePath();
        ctx.fillStyle = fillColor;
        ctx.fill();
      }

      // Draw Point Dots
      for (const pt of points) {
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0a0a0f';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };

    // Series 1: Sales (Cyan with soft gradient)
    const salesGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
    salesGrad.addColorStop(0, 'rgba(6, 182, 212, 0.25)');
    salesGrad.addColorStop(1, 'rgba(6, 182, 212, 0.0)');
    drawSeries((d) => d.sales, '#06b6d4', salesGrad);

    // Series 2: Credit Given (Amber)
    drawSeries((d) => d.creditGiven, '#f59e0b');

    // Series 3: Cash Received (Emerald)
    drawSeries((d) => d.cashReceived, '#10b981');

    // X Axis Labels
    ctx.fillStyle = 'rgba(161, 161, 170, 0.8)';
    ctx.font = '9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    const labelInterval = summary.period === 'week' ? 1 : 5;
    for (let i = 0; i < data.length; i += labelInterval) {
      const x = padLeft + i * stepX;
      ctx.fillText(data[i].label, x, height - padBottom + 6);
    }
  }, [summary]);

  return (
    <div className="w-full overflow-hidden">
      <canvas ref={canvasRef} className="w-full block" />
      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-zinc-400">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
          <span>{isHi ? 'कुल बिक्री (Sales)' : 'Total Sales'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span>{isHi ? 'उधार दिया (Credit)' : 'Credit Given'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span>{isHi ? 'रोकड़ जमा (Cash/UPI)' : 'Cash In'}</span>
        </div>
      </div>
    </div>
  );
};
