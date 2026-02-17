'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Plus, 
  Search, 
  Filter, 
  Bot,
  MoreVertical,
  Play,
  Pause,
  Trash2,
  Edit,
  Copy,
} from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { AgentCard } from '@/components/AgentCard';
import { cn } from '@/lib/utils';
import type { Agent } from '@/lib/types';

export default function AgentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: agentsData, isLoading } = useQuery<{ data: Agent[]; meta?: { total: number } }>({
    queryKey: ['agents', search, statusFilter],
    queryFn: () => api.getAgents({ search, pageSize: 50 }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'inactive' }) =>
      api.toggleAgentStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteAgent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });

  const agents = agentsData?.data || [];
  const filteredAgents = agents.filter((agent) => {
    if (statusFilter !== 'all' && agent.status !== statusFilter) return false;
    if (search && !agent.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: agents.length,
    active: agents.filter((a) => a.status === 'active').length,
    inactive: agents.filter((a) => a.status === 'inactive').length,
    draft: agents.filter((a) => a.status === 'draft').length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Voice Agents
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Manage your AI voice agents
          </p>
        </div>
        <Link
          href="/agents/builder"
          className="btn-primary gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Agent
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total Agents</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {stats.total}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Active</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {stats.active}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Inactive</p>
          <p className="text-2xl font-bold text-slate-600 dark:text-slate-400 mt-1">
            {stats.inactive}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Draft</p>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">
            {stats.draft}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search agents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'active', 'inactive', 'draft'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'btn capitalize',
                statusFilter === status
                  ? 'btn-primary'
                  : 'btn-secondary'
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Agents Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
                  <div>
                    <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
                    <div className="h-3 w-16 bg-slate-200 dark:bg-slate-700 rounded mt-2" />
                  </div>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded" />
                <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-700 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredAgents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAgents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onToggle={() =>
                toggleMutation.mutate({
                  id: agent.id,
                  status: agent.status === 'active' ? 'inactive' : 'active',
                })
              }
              onDelete={() => deleteMutation.mutate(agent.id)}
            />
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <Bot className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
            No agents found
          </h3>
          <p className="text-slate-500 dark:text-slate-400 mb-4">
            {search || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Create your first voice agent to get started'}
          </p>
          {!search && statusFilter === 'all' && (
            <Link href="/agents/builder" className="btn-primary">
              <Plus className="w-4 h-4 mr-2" />
              Create Agent
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
