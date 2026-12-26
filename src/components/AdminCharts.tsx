import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BestSellerRow, ChartDataPoint, OrderBreakdown } from '../services/adminAnalytics';

interface ChartProps {
  data: ChartDataPoint[];
  darkMode: boolean;
  height?: number;
}

const formatRs = (val: unknown) => `Rs. ${Number(val ?? 0).toLocaleString()}`;

export const SalesRevenueChart: React.FC<ChartProps> = ({
  data,
  darkMode,
  height = 270,
}) => {
  const axisColor = darkMode ? '#94a3b8' : '#58695e';
  const gridColor = darkMode ? '#1e293b' : '#e6f0ea';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    border: `1px solid ${darkMode ? '#334155' : '#cbe5d5'}`,
    borderRadius: '12px',
    color: darkMode ? '#f8fafc' : '#101f16',
    fontSize: '12px',
  };

  if (data.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed text-xs font-medium ${
          darkMode
            ? 'border-slate-700 text-slate-400 bg-slate-900/40'
            : 'border-[#d6ebd9] text-[#58695e] bg-[#f8fcfa]'
        }`}
        style={{ height }}
      >
        No orders recorded in this date range yet.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="kmRevGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#054223" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#054223" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} />
          <YAxis
            tick={{ fill: axisColor, fontSize: 11 }}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
          />
          <Tooltip contentStyle={tooltipStyle} formatter={formatRs} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Net Revenue"
            stroke="#054223"
            strokeWidth={2.5}
            fill="url(#kmRevGrad)"
          />
          <Line
            type="monotone"
            dataKey="previousSales"
            name="Previous Period"
            stroke="#f6c431"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const OrdersTrendChart: React.FC<ChartProps> = ({
  data,
  darkMode,
  height = 240,
}) => {
  const axisColor = darkMode ? '#94a3b8' : '#58695e';
  const gridColor = darkMode ? '#1e293b' : '#e6f0ea';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    border: `1px solid ${darkMode ? '#334155' : '#cbe5d5'}`,
    borderRadius: '12px',
    color: darkMode ? '#f8fafc' : '#101f16',
    fontSize: '12px',
  };

  if (data.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed text-xs font-medium ${
          darkMode
            ? 'border-slate-700 text-slate-400 bg-slate-900/40'
            : 'border-[#d6ebd9] text-[#58695e] bg-[#f8fcfa]'
        }`}
        style={{ height }}
      >
        No order activity for this period.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="orders" name="Orders" fill="#0d6e3d" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const CustomerGrowthChart: React.FC<ChartProps> = ({
  data,
  darkMode,
  height = 240,
}) => {
  const axisColor = darkMode ? '#94a3b8' : '#58695e';
  const gridColor = darkMode ? '#1e293b' : '#e6f0ea';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    border: `1px solid ${darkMode ? '#334155' : '#cbe5d5'}`,
    borderRadius: '12px',
    color: darkMode ? '#f8fafc' : '#101f16',
    fontSize: '12px',
  };

  if (data.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed text-xs font-medium ${
          darkMode
            ? 'border-slate-700 text-slate-400 bg-slate-900/40'
            : 'border-[#d6ebd9] text-[#58695e] bg-[#f8fcfa]'
        }`}
        style={{ height }}
      >
        No customer activity for this period.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Line
            type="monotone"
            dataKey="customers"
            name="Active Buyers"
            stroke="#f6c431"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: '#f6c431' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export const ProductPerformanceChart: React.FC<{
  products: BestSellerRow[];
  darkMode: boolean;
  height?: number;
}> = ({ products, darkMode, height = 260 }) => {
  const top = products.slice(0, 6).map((p) => ({
    name: p.name.length > 18 ? `${p.name.slice(0, 18)}…` : p.name,
    sales: p.totalSales,
    units: p.unitsSold,
  }));
  const axisColor = darkMode ? '#94a3b8' : '#58695e';
  const gridColor = darkMode ? '#1e293b' : '#e6f0ea';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    border: `1px solid ${darkMode ? '#334155' : '#cbe5d5'}`,
    borderRadius: '12px',
    color: darkMode ? '#f8fafc' : '#101f16',
    fontSize: '12px',
  };

  if (top.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed text-xs font-medium ${
          darkMode
            ? 'border-slate-700 text-slate-400 bg-slate-900/40'
            : 'border-[#d6ebd9] text-[#58695e] bg-[#f8fcfa]'
        }`}
        style={{ height }}
      >
        No product sales data yet.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={top} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis
            type="number"
            tick={{ fill: axisColor, fontSize: 11 }}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={115}
            tick={{ fill: axisColor, fontSize: 11 }}
          />
          <Tooltip contentStyle={tooltipStyle} formatter={formatRs} />
          <Bar dataKey="sales" name="Revenue" fill="#054223" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

const STATUS_COLORS: Record<string, string> = {
  Pending: '#f59e0b',
  Processing: '#3b82f6',
  Shipped: '#6366f1',
  'Out for Delivery': '#0ea5e9',
  Delivered: '#10b981',
  Cancelled: '#ef4444',
  Returned: '#a855f7',
};

export const OrderStatusPieChart: React.FC<{
  breakdown: OrderBreakdown;
  darkMode: boolean;
  height?: number;
}> = ({ breakdown, darkMode, height = 240 }) => {
  const data = [
    { name: 'Pending', value: breakdown.pending },
    { name: 'Processing', value: breakdown.processing },
    { name: 'Shipped', value: breakdown.shipped },
    { name: 'Out for Delivery', value: breakdown.outForDelivery },
    { name: 'Delivered', value: breakdown.delivered },
    { name: 'Cancelled', value: breakdown.cancelled },
    { name: 'Returned', value: breakdown.returned },
  ].filter((d) => d.value > 0);

  if (data.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed text-xs font-medium ${
          darkMode
            ? 'border-slate-700 text-slate-400 bg-slate-900/40'
            : 'border-[#d6ebd9] text-[#58695e] bg-[#f8fcfa]'
        }`}
        style={{ height }}
      >
        No orders to break down.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#64748b'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: darkMode ? '#0f172a' : '#ffffff',
              border: `1px solid ${darkMode ? '#334155' : '#cbe5d5'}`,
              borderRadius: '12px',
              color: darkMode ? '#f8fafc' : '#101f16',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};
