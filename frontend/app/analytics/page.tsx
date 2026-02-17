'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Phone,
  Clock,
  Users,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Filter,
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '@/lib/api';
import { MetricsCard } from '@/components/MetricsCard';
import { formatNumber, formatDuration, cn } from '@/lib/utils';
import type { AnalyticsMetrics, ChartData, AgentStats } from '@/lib/types';

const COLORS = ['#0ea5e9', '#d946ef', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');

  const { data: metrics, isLoading: metricsLoading } = useQuery<AnalyticsMetrics>({
    queryKey: ['metrics', period],
    queryFn: () => api.getMetrics(period),
  });

  const { data: chartData } = useQuery<ChartData[]>({
    queryKey: ['chart', period],
    queryFn: () => api.getChartData(period),
  });

  const { data: agentStats } = useQuery<AgentStats[]>({
    queryKey: ['agent-stats', period],
    queryFn: () => api.getAgentStats(period),
  });

  const metricsCards = [
    {
      title: 'Total Calls',
      value: formatNumber(metrics?.totalCalls || 0),
      change: metrics?.callsGrowth || 0,
      icon: Phone,
      color: 'primary' as const,
    },
    {
      title: 'Total Minutes',
      value: formatNumber(metrics?.totalMinutes || 0),
      change: metrics?.minutesGrowth || 0,
      icon: Clock,
      color: 'accent' as const,
    },
    {
      title: 'Avg Duration',
      value: formatDuration(metrics?.avgDuration || 0),
      change: 2.3,
      icon: Activity,
      color: 'green' as const,
    },
    {
      title: 'Success Rate',
      value: `${metrics?.successRate || 0}%`,
      change: 3.1,
      icon: TrendingUp,
      color: 'emerald' as const,
    },
  ];

  // Mock data for demo
  const mockChartData = chartData || [
    { date: '2024-01-01', calls: 45, minutes: 120, success: 42 },
    { date: '2024-01-02', calls: 52, minutes: 145, success: 50 },
    { date: '2024-01-03', calls: 38, minutes: 98, success: 36 },
    { date: '2024-01-04', calls: 65, minutes: 180, success: 62 },
    { date: '2024-01-05', calls: 78, minutes: 210, success: 75 },
    { date: '2024-01-06', calls: 55, minutes: 150, success: 53 },
    { date: '2024-01-07', calls: 82, minutes: 230, success: 79 },
  ];

  const mockAgentStats = agentStats || [
    { agentId: '1', agentName: 'Sales Bot', calls: 234, avgDuration: 180, successRate: 94, sentiment: { positive: 60, neutral: 30, negative: 10 } },
    { agentId: '2', agentName: 'Support Agent', calls: 456, avgDuration: 240, successRate: 89, sentiment: { positive: 55, neutral: 35, negative: 10 } },
    { agentId: '3', agentName: 'Appointment Setter', calls: 189, avgDuration: 120, successRate: 92, sentiment: { positive: 65, neutral: 25, negative: 10 } },
    { agentId: '4', agentName: 'Survey Bot', calls: 312, avgDuration: 90, successRate: 96, sentiment: { positive: 50, neutral: 40, negative: 10 } },
  ];

  const sentimentData = [
    { name: 'Positive', value: 58 },
    { name: 'Neutral', value: 32 },
    { name: 'Negative', value: 10 },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Analytics
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Performance insights and metrics
          </p>
        </div>
        <div className="flex gap-2">
          {(['7d', '30d', '90d'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn('btn', period === p ? 'btn-primary' : 'btn-secondary')}
            >
              {p === '7d' ? '7 days' : p === '30d' ? '30 days' : '90 days'}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricsCards.map((metric, index) => (
          <MetricsCard
            key={index}
            title={metric.title}
            value={metric.value}
            change={metric.change}
            icon={metric.icon}
            color={metric.color}
            loading={metricsLoading}
          />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calls Over Time */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            Calls Over Time
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockChartData}>
                <defs>
                  <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                  labelFormatter={(v) => new Date(v).toLocaleDateString()}
                />
                <Area
                  type="monotone"
                  dataKey="calls"
                  stroke="#0ea5e9"
                  fillOpacity={1}
                  fill="url(#colorCalls)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Minutes Over Time */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            Talk Time (Minutes)
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                  labelFormatter={(v) => new Date(v).toLocaleDateString()}
                />
                <Bar dataKey="minutes" fill="#d946ef" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent Performance */}
        <div className="lg:col-span-2 card p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            Agent Performance
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <th className="pb-3 font-medium">Agent</th>
                  <th className="pb-3 font-medium">Calls</th>
                  <th className="pb-3 font-medium">Avg Duration</th>
                  <th className="pb-3 font-medium">Success Rate</th>
                  <th className="pb-3 font-medium">Sentiment</th>
                </tr>
              </thead>
              <tbody>
                {mockAgentStats.map((agent, index) => (
                  <tr key={agent.agentId} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        >
                          {agent.agentName.charAt(0)}
                        </div>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {agent.agentName}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 text-slate-600 dark:text-slate-400">
                      {formatNumber(agent.calls)}
                    </td>
                    <td className="py-4 text-slate-600 dark:text-slate-400">
                      {formatDuration(agent.avgDuration)}
                    </td>
                    <td className="py-4">
                      <span className={cn(
                        'font-medium',
                        agent.successRate >= 90 ? 'text-green-600 dark:text-green-400' :
                        agent.successRate >= 80 ? 'text-yellow-600 dark:text-yellow-400' :
                        'text-red-600 dark:text-red-400'
                      )}>
                        {agent.successRate}%
                      </span>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full flex">
                            <div
                              className="bg-green-500"
                              style={{ width: `${agent.sentiment.positive}%` }}
                            />
                            <div
                              className="bg-slate-400"
                              style={{ width: `${agent.sentiment.neutral}%` }}
                            />
                            <div
                              className="bg-red-500"
                              style={{ width: `${agent.sentiment.negative}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sentiment Distribution */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            Overall Sentiment
          </h3>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sentimentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sentimentData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 0 ? '#10b981' : index === 1 ? '#94a3b8' : '#ef4444'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            {sentimentData.map((item, index) => (
              <div key={item.name} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor: index === 0 ? '#10b981' : index === 1 ? '#94a3b8' : '#ef4444',
                  }}
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {item.name}: {item.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
