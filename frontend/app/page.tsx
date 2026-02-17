'use client';

import { useQuery } from '@tanstack/react-query';
import { 
  Phone, 
  Clock, 
  TrendingUp, 
  Bot, 
  ArrowUpRight, 
  ArrowDownRight,
  Activity,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { MetricsCard } from '@/components/MetricsCard';
import { AgentCard } from '@/components/AgentCard';
import { CallHistory } from '@/components/CallHistory';
import { formatNumber, formatDuration } from '@/lib/utils';
import type { Agent, Call, AnalyticsMetrics } from '@/lib/types';

export default function Dashboard() {
  const { data: metrics, isLoading: metricsLoading } = useQuery<AnalyticsMetrics>({
    queryKey: ['metrics'],
    queryFn: () => api.getMetrics('7d'),
  });

  const { data: agentsData } = useQuery<{ data: Agent[] }>({
    queryKey: ['agents'],
    queryFn: () => api.getAgents({ pageSize: 5 }),
  });

  const { data: callsData } = useQuery<{ data: Call[] }>({
    queryKey: ['calls'],
    queryFn: () => api.getCalls({ pageSize: 10 }),
  });

  const activeAgents = agentsData?.data?.filter((a) => a.status === 'active') || [];
  const recentCalls = callsData?.data || [];

  const metricsCards = [
    {
      title: 'Total Calls',
      value: formatNumber(metrics?.totalCalls || 0),
      change: metrics?.callsGrowth || 0,
      icon: Phone,
      color: 'primary',
    },
    {
      title: 'Total Minutes',
      value: formatNumber(metrics?.totalMinutes || 0),
      change: metrics?.minutesGrowth || 0,
      icon: Clock,
      color: 'accent',
    },
    {
      title: 'Avg Duration',
      value: formatDuration(metrics?.avgDuration || 0),
      change: 5.2,
      icon: Activity,
      color: 'green',
    },
    {
      title: 'Success Rate',
      value: `${metrics?.successRate || 0}%`,
      change: 2.1,
      icon: TrendingUp,
      color: 'emerald',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Overview of your voice AI platform
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-500 dark:text-slate-400">
            Last 7 days
          </span>
          <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
            <Activity className="w-4 h-4" />
            <span className="text-sm font-medium">Live</span>
          </div>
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
            color={metric.color as 'primary' | 'accent' | 'green' | 'emerald'}
            loading={metricsLoading}
          />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Agents */}
        <div className="lg:col-span-2">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Active Agents
              </h2>
              <a
                href="/agents"
                className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
              >
                View all
              </a>
            </div>
            {activeAgents.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeAgents.slice(0, 4).map((agent) => (
                  <AgentCard key={agent.id} agent={agent} compact />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-slate-500 dark:text-slate-400">
                <Bot className="w-12 h-12 mb-3 opacity-50" />
                <p className="text-sm">No active agents</p>
                <a
                  href="/agents/builder"
                  className="mt-3 text-sm text-primary-600 dark:text-primary-400 hover:underline"
                >
                  Create your first agent
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="space-y-4">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Platform Status
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Active Agents
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Running smoothly
                    </p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {activeAgents.length}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <Phone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Calls Today
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Last 24 hours
                    </p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {formatNumber(metrics?.totalCalls || 0)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Success Rate
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Goal: 95%
                    </p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {metrics?.successRate || 0}%
                </span>
              </div>
            </div>
          </div>

          {/* Alerts */}
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Alerts
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                    Usage at 80%
                  </p>
                  <p className="text-xs text-yellow-600 dark:text-yellow-400">
                    Consider upgrading your plan
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Calls */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Recent Calls
          </h2>
          <a
            href="/calls"
            className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
          >
            View all
          </a>
        </div>
        <CallHistory calls={recentCalls} compact />
      </div>
    </div>
  );
}
