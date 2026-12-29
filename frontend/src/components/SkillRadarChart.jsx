import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { useChartTheme } from '../hooks/useChartTheme';

export default function SkillRadarChart({ skills = [], height = 290 }) {
  const chart = useChartTheme();
  const data = skills.slice(0, 8).map((s) => ({
    subject: s.skill || s.skill_name || s.name,
    score: Number(s.score ?? s.proficiency_score ?? 0),
    fullMark: 100,
    status: s.status || 'Evaluated',
  }));

  if (data.length < 3) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed px-6 text-center text-xs text-theme-body"
        style={{
          height,
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-elevated)',
        }}
      >
        Complete at least 3 skill-linked challenges to unlock the radar competency map.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={chart.grid} />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: chart.axis, fontSize: 11, fontWeight: 500 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: chart.axisMuted, fontSize: 10 }}
            stroke={chart.grid}
          />
          <Tooltip
            contentStyle={chart.tooltipStyle}
            labelStyle={chart.labelStyle}
            itemStyle={chart.itemStyle}
            formatter={(val, _name, props) => [
              `${val}/100 (${props.payload.status})`,
              'Proficiency',
            ]}
          />
          <Radar
            name="Proficiency"
            dataKey="score"
            stroke={chart.primary}
            strokeWidth={2}
            fill={chart.primary}
            fillOpacity={chart.isDark ? 0.28 : 0.22}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
