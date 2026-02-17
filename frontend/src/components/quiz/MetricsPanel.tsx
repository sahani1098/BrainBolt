'use client';
import React, { useEffect, useState } from 'react';
import { Metrics } from '@/types';
import { api } from '@/lib/api';

interface MetricsPanelProps {
  userId: string;
  totalScore: number;
  streak: number;
}

export const MetricsPanel = React.memo(({ userId, totalScore, streak }: MetricsPanelProps) => {
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  useEffect(() => {
    if (!userId) return;
    api.getMetrics(userId).then(setMetrics).catch(() => {});
  }, [userId, totalScore, streak]);

  if (!metrics) return null;

  const maxHistVal = Math.max(...Object.values(metrics.difficultyHistogram), 1);

  return (
    <div style={{
      background: 'var(--clr-surface)',
      border: '1px solid var(--clr-border)',
      borderRadius: 'var(--radius-xl)',
      padding: 'var(--sp-6)',
    }}>
      <h3 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, marginBottom: 'var(--sp-5)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>📊</span> Your Stats
      </h3>

      {/* Key stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)' }}>
        <Stat label="Accuracy" value={`${metrics.accuracy}%`} color={metrics.accuracy >= 60 ? 'var(--clr-correct)' : 'var(--clr-wrong)'} />
        <Stat label="Answered" value={metrics.totalAnswered} />
        <Stat label="×Multiplier" value={`×${metrics.streakMultiplier}`} color="var(--clr-warn)" />
      </div>

      {/* Recent performance */}
      <div style={{ marginBottom: 'var(--sp-5)' }}>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-2)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--sp-2)' }}>
          Last 5 answers
        </div>
        <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
          {metrics.recentPerformance.last5.length === 0 && (
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-3)' }}>No answers yet</span>
          )}
          {metrics.recentPerformance.last5.map((c, i) => (
            <div key={i} style={{
              width: 32, height: 32,
              borderRadius: 'var(--radius-md)',
              background: c ? 'rgba(0,255,135,0.2)' : 'rgba(255,51,102,0.2)',
              border: `1px solid ${c ? 'var(--clr-correct)' : 'var(--clr-wrong)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14,
            }}>
              {c ? '✓' : '✗'}
            </div>
          ))}
        </div>
      </div>

      {/* Difficulty histogram */}
      <div>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-2)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 'var(--sp-3)' }}>
          Difficulty distribution
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 60 }}>
          {Object.entries(metrics.difficultyHistogram).map(([d, count]) => {
            const pct = (count / maxHistVal) * 100;
            const colors = ['', '#00FF87','#2EFF6A','#8BFF2E','#FFD700','#FFB800','#FF8C00','#FF5500','#FF2222','#CC00FF','#00E5FF'];
            return (
              <div key={d} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <div style={{
                  width: '100%',
                  height: `${Math.max(pct, count > 0 ? 8 : 0)}%`,
                  background: colors[Number(d)] || 'var(--clr-border)',
                  borderRadius: '2px 2px 0 0',
                  transition: 'height 0.5s ease',
                  minHeight: count > 0 ? 4 : 0,
                  opacity: count > 0 ? 1 : 0.3,
                }} />
                <span style={{ fontSize: 9, color: 'var(--clr-text-3)', fontFamily: 'var(--font-mono)' }}>{d}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
MetricsPanel.displayName = 'MetricsPanel';

function Stat({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div style={{
      textAlign: 'center',
      padding: 'var(--sp-3)',
      background: 'var(--clr-bg-2)',
      borderRadius: 'var(--radius-md)',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-lg)', fontWeight: 800, color: color || 'var(--clr-text)' }}>
        {value}
      </div>
      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-2)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
        {label}
      </div>
    </div>
  );
}
