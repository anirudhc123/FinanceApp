import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../ThemeContext';
import { formatINRShort } from '../utils/format';

/** Donut chart: each slice is a stroked circle arc. */
export function DonutChart({ data, size = 160, thickness = 22, centerLabel, centerValue }: {
  data: { value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const { colors } = useTheme();
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  const total = data.reduce((s, d) => s + d.value, 0);
  const gap = data.length > 1 ? 2 : 0;
  let offset = 0;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.border} strokeWidth={thickness} fill="none" />
          {total > 0 && data.map((d, i) => {
            const len = (d.value / total) * circumference;
            const dash = Math.max(len - gap, 0.1);
            const el = (
              <Circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={d.color}
                strokeWidth={thickness}
                fill="none"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
        </G>
      </Svg>
      <View style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        alignItems: 'center', justifyContent: 'center',
      }}>
        {centerLabel && <Text style={{ fontSize: 12, color: colors.muted }}>{centerLabel}</Text>}
        {centerValue && <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{centerValue}</Text>}
      </View>
    </View>
  );
}

/** Grouped bar chart of income vs expense per month. */
export function IncomeExpenseBars({ data, width, height = 170 }: {
  data: { label: string; income: number; expense: number }[];
  width: number;
  height?: number;
}) {
  const { colors } = useTheme();
  const top = 16;
  const bottom = 22;
  const chartH = height - top - bottom;
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const groupW = width / Math.max(1, data.length);
  const barW = Math.min(14, groupW / 3.2);

  return (
    <Svg width={width} height={height}>
      <Line x1={0} x2={width} y1={top + chartH} y2={top + chartH} stroke={colors.border} strokeWidth={1} />
      <SvgText x={0} y={10} fontSize={10} fill={colors.muted}>{formatINRShort(max)}</SvgText>
      {data.map((d, i) => {
        const cx = groupW * i + groupW / 2;
        const ih = (d.income / max) * chartH;
        const eh = (d.expense / max) * chartH;
        return (
          <G key={d.label + i}>
            <Rect x={cx - barW - 1} y={top + chartH - ih} width={barW} height={ih} rx={3} fill={colors.income} />
            <Rect x={cx + 1} y={top + chartH - eh} width={barW} height={eh} rx={3} fill={colors.expense} />
            <SvgText x={cx} y={height - 6} fontSize={11} fill={colors.muted} textAnchor="middle">{d.label}</SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
