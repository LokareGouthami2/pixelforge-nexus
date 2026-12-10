import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { shortDate } from './api.js';
export default function Chart({
  data,
  x,
  y,
  kind = 'bar',
  color = '#a581ff',
  date = false,
  integer = true,
}) {
  if (!data.length)
    return <div className="empty">No records for this chart.</div>;
  const Common = kind === 'area' ? AreaChart : BarChart;
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <Common
          data={data}
          margin={{ top: 12, left: -24, right: 10, bottom: 4 }}
        >
          <CartesianGrid
            stroke="var(--line)"
            strokeDasharray="4 5"
            vertical={false}
          />
          <XAxis
            dataKey={x}
            axisLine={false}
            tickLine={false}
            tickFormatter={date ? shortDate : undefined}
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
            interval="preserveStartEnd"
          />
          <YAxis
            allowDecimals={!integer}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
          />
          <Tooltip
            labelFormatter={date ? shortDate : undefined}
            cursor={{ fill: 'var(--line)' }}
            contentStyle={{
              background: 'var(--panel)',
              border: '1px solid var(--line)',
              borderRadius: 8,
              color: 'var(--text)',
            }}
            itemStyle={{ color: 'var(--text)' }}
          />
          {kind === 'area' ? (
            <Area
              type="monotone"
              dataKey={y}
              stroke={color}
              fill={color}
              fillOpacity={0.15}
              isAnimationActive={false}
            />
          ) : (
            <Bar
              dataKey={y}
              fill={color}
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
              isAnimationActive={false}
            />
          )}
        </Common>
      </ResponsiveContainer>
    </div>
  );
}
