'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Phone,
  Search,
  Filter,
  Download,
  PhoneIncoming,
  PhoneOutgoing,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  FileText,
} from 'lucide-react';
import { api } from '@/lib/api';
import { TranscriptViewer } from '@/components/TranscriptViewer';
import { cn, formatDuration, formatRelativeTime, formatPhoneNumber } from '@/lib/utils';
import type { Call } from '@/lib/types';

const statusConfig = {
  ongoing: { icon: Phone, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  completed: { icon: CheckCircle, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/30' },
  missed: { icon: AlertTriangle, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900/30' },
  failed: { icon: XCircle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30' },
};

export default function CallsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCall, setSelectedCall] = useState<Call | null>(null);

  const { data: callsData, isLoading } = useQuery<{ data: Call[] }>({
    queryKey: ['calls', statusFilter],
    queryFn: () => api.getCalls({ pageSize: 100, status: statusFilter === 'all' ? undefined : statusFilter }),
  });

  const calls = callsData?.data || [];
  const filteredCalls = calls.filter((call) => {
    if (search) {
      const searchLower = search.toLowerCase();
      return (
        call.agentName.toLowerCase().includes(searchLower) ||
        call.phoneNumber.includes(search) ||
        call.id.includes(search)
      );
    }
    return true;
  });

  const stats = {
    total: calls.length,
    completed: calls.filter((c) => c.status === 'completed').length,
    ongoing: calls.filter((c) => c.status === 'ongoing').length,
    failed: calls.filter((c) => c.status === 'failed').length,
    totalMinutes: calls.reduce((acc, c) => acc + (c.duration || 0), 0) / 60,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Call History
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            View and manage all calls
          </p>
        </div>
        <button className="btn-secondary gap-2">
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total Calls</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {stats.total}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Completed</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
            {stats.completed}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Ongoing</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {stats.ongoing}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Failed</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
            {stats.failed}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total Minutes</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {Math.round(stats.totalMinutes)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by agent, phone, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'ongoing', 'completed', 'missed', 'failed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'btn capitalize',
                statusFilter === status ? 'btn-primary' : 'btn-secondary'
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calls List */}
        <div className="lg:col-span-2">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="card p-4 animate-pulse">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <div className="flex-1">
                      <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded" />
                      <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded mt-2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredCalls.length > 0 ? (
            <div className="space-y-2">
              {filteredCalls.map((call) => {
                const config = statusConfig[call.status];
                const StatusIcon = config.icon;
                return (
                  <div
                    key={call.id}
                    onClick={() => setSelectedCall(call)}
                    className={cn(
                      'card p-4 cursor-pointer transition-all hover:shadow-md',
                      selectedCall?.id === call.id && 'ring-2 ring-primary-500'
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', config.bg)}>
                        <StatusIcon className={cn('w-5 h-5', config.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 dark:text-white truncate">
                            {call.agentName}
                          </span>
                          <span className={cn('badge capitalize', `badge-${call.status === 'completed' ? 'success' : call.status === 'failed' ? 'error' : call.status === 'ongoing' ? 'info' : 'warning'}`)}>
                            {call.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            {call.direction === 'inbound' ? (
                              <PhoneIncoming className="w-3 h-3" />
                            ) : (
                              <PhoneOutgoing className="w-3 h-3" />
                            )}
                            {formatPhoneNumber(call.phoneNumber)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(call.duration)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {formatRelativeTime(call.startedAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card p-12 text-center">
              <Phone className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                No calls found
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                {search || statusFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Calls will appear here when agents receive calls'}
              </p>
            </div>
          )}
        </div>

        {/* Call Details */}
        <div className="lg:col-span-1">
          {selectedCall ? (
            <div className="card sticky top-6">
              <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Call Details
                </h3>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">ID</span>
                    <span className="font-mono text-slate-900 dark:text-white">{selectedCall.id}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Agent</span>
                    <span className="text-slate-900 dark:text-white">{selectedCall.agentName}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Phone</span>
                    <span className="text-slate-900 dark:text-white">
                      {formatPhoneNumber(selectedCall.phoneNumber)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Duration</span>
                    <span className="text-slate-900 dark:text-white">
                      {formatDuration(selectedCall.duration)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Direction</span>
                    <span className="capitalize text-slate-900 dark:text-white">
                      {selectedCall.direction}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  {selectedCall.recordingUrl && (
                    <button className="btn-secondary flex-1 gap-2">
                      <Play className="w-4 h-4" />
                      Play
                    </button>
                  )}
                  {selectedCall.transcript && (
                    <button className="btn-secondary flex-1 gap-2">
                      <FileText className="w-4 h-4" />
                      Transcript
                    </button>
                  )}
                </div>
              </div>

              {/* Summary */}
              {selectedCall.summary && (
                <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                  <h4 className="font-medium text-slate-900 dark:text-white mb-2">
                    Summary
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {selectedCall.summary}
                  </p>
                </div>
              )}

              {/* Transcript */}
              {selectedCall.transcript && (
                <div className="p-6">
                  <h4 className="font-medium text-slate-900 dark:text-white mb-3">
                    Transcript
                  </h4>
                  <TranscriptViewer transcript={selectedCall.transcript} />
                </div>
              )}
            </div>
          ) : (
            <div className="card p-6 text-center">
              <Phone className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Select a call to view details
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
