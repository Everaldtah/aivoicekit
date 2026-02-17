import dataStore from '../../stores';
import { CallMetrics, AgentAnalytics, Call, CallStatus, CallDirection } from '../../types';
import logger from '../../utils/logger';

interface DateRange {
  start: Date;
  end: Date;
}

/**
 * Analytics Service - Track and analyze call metrics
 */
class AnalyticsService {
  /**
   * Get overall call metrics
   */
  getOverallMetrics(dateRange?: DateRange): CallMetrics {
    let calls = dataStore.getAllCalls();

    // Filter by date range if provided
    if (dateRange) {
      calls = calls.filter(call => 
        call.startedAt >= dateRange.start && call.startedAt <= dateRange.end
      );
    }

    const completedCalls = calls.filter(c => c.status === 'completed');
    const failedCalls = calls.filter(c => c.status === 'failed');
    
    const totalDuration = completedCalls.reduce((sum, c) => sum + (c.duration || 0), 0);
    const averageDuration = completedCalls.length > 0 
      ? totalDuration / completedCalls.length 
      : 0;

    // Group calls by status
    const callsByStatus: Record<CallStatus, number> = {
      initiated: 0,
      ringing: 0,
      'in-progress': 0,
      completed: 0,
      failed: 0,
      'no-answer': 0,
    };

    calls.forEach(call => {
      callsByStatus[call.status]++;
    });

    // Group calls by direction
    const callsByDirection: Record<CallDirection, number> = {
      inbound: 0,
      outbound: 0,
    };

    calls.forEach(call => {
      callsByDirection[call.direction]++;
    });

    // Group calls by agent
    const callsByAgent: Record<string, number> = {};
    calls.forEach(call => {
      callsByAgent[call.agentId] = (callsByAgent[call.agentId] || 0) + 1;
    });

    return {
      totalCalls: calls.length,
      completedCalls: completedCalls.length,
      failedCalls: failedCalls.length,
      averageDuration,
      totalDuration,
      callsByStatus,
      callsByDirection,
      callsByAgent,
    };
  }

  /**
   * Get analytics for a specific agent
   */
  getAgentAnalytics(agentId: string, dateRange?: DateRange): AgentAnalytics {
    let calls = dataStore.getCallsByAgent(agentId);

    // Filter by date range if provided
    if (dateRange) {
      calls = calls.filter(call => 
        call.startedAt >= dateRange.start && call.startedAt <= dateRange.end
      );
    }

    const completedCalls = calls.filter(c => c.status === 'completed');
    const failedCalls = calls.filter(c => c.status === 'failed');
    
    const totalDuration = completedCalls.reduce((sum, c) => sum + (c.duration || 0), 0);
    const averageDuration = completedCalls.length > 0 
      ? totalDuration / completedCalls.length 
      : 0;

    // Get average turns from conversations
    const conversations = dataStore.getAllConversations()
      .filter(ctx => ctx.agentId === agentId);
    
    const averageTurns = conversations.length > 0
      ? conversations.reduce((sum, c) => sum + c.turnCount, 0) / conversations.length
      : 0;

    // Calculate success rate
    const successRate = calls.length > 0 
      ? completedCalls.length / calls.length 
      : 0;

    // Get top intents
    const intentCounts: Record<string, number> = {};
    conversations.forEach(ctx => {
      if (ctx.intent) {
        intentCounts[ctx.intent] = (intentCounts[ctx.intent] || 0) + 1;
      }
    });

    const topIntents = Object.entries(intentCounts)
      .map(([intent, count]) => ({ intent, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      agentId,
      totalCalls: calls.length,
      successRate,
      averageDuration,
      averageTurns,
      topIntents,
    };
  }

  /**
   * Get call history with filters
   */
  getCallHistory(options: {
    agentId?: string;
    status?: CallStatus;
    direction?: CallDirection;
    page?: number;
    limit?: number;
    dateRange?: DateRange;
  }): {
    calls: Call[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  } {
    let calls = dataStore.getAllCalls();

    // Apply filters
    if (options.agentId) {
      calls = calls.filter(c => c.agentId === options.agentId);
    }

    if (options.status) {
      calls = calls.filter(c => c.status === options.status);
    }

    if (options.direction) {
      calls = calls.filter(c => c.direction === options.direction);
    }

    if (options.dateRange) {
      calls = calls.filter(call => 
        call.startedAt >= options.dateRange!.start && 
        call.startedAt <= options.dateRange!.end
      );
    }

    // Sort by date (newest first)
    calls.sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());

    const total = calls.length;
    const page = options.page || 1;
    const limit = options.limit || 20;
    const hasMore = page * limit < total;

    // Apply pagination
    const start = (page - 1) * limit;
    calls = calls.slice(start, start + limit);

    return {
      calls,
      total,
      page,
      limit,
      hasMore,
    };
  }

  /**
   * Get real-time statistics
   */
  getRealTimeStats(): {
    activeCalls: number;
    activeAgents: number;
    callsLastHour: number;
    averageWaitTime: number;
  } {
    const calls = dataStore.getAllCalls();
    const agents = dataStore.getAllAgents();
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const activeCalls = calls.filter(
      c => c.status === 'in-progress' || c.status === 'ringing'
    ).length;

    const activeAgents = agents.filter(a => a.status === 'active').length;

    const callsLastHour = calls.filter(
      c => c.startedAt >= oneHourAgo
    ).length;

    // Calculate average wait time (time from initiated to in-progress)
    const recentCalls = calls.filter(c => c.startedAt >= oneHourAgo);
    let totalWaitTime = 0;
    let waitTimeCount = 0;

    recentCalls.forEach(call => {
      if (call.metadata?.waitTime) {
        totalWaitTime += call.metadata.waitTime as number;
        waitTimeCount++;
      }
    });

    const averageWaitTime = waitTimeCount > 0 
      ? totalWaitTime / waitTimeCount 
      : 0;

    return {
      activeCalls,
      activeAgents,
      callsLastHour,
      averageWaitTime,
    };
  }

  /**
   * Export call data (for reporting)
   */
  exportCallData(options: {
    agentId?: string;
    dateRange?: DateRange;
    format?: 'json' | 'csv';
  }): string {
    let calls = options.agentId 
      ? dataStore.getCallsByAgent(options.agentId)
      : dataStore.getAllCalls();

    if (options.dateRange) {
      calls = calls.filter(call => 
        call.startedAt >= options.dateRange!.start && 
        call.startedAt <= options.dateRange!.end
      );
    }

    logger.info('Exporting call data', { 
      callCount: calls.length, 
      format: options.format || 'json' 
    });

    if (options.format === 'csv') {
      return this.formatAsCsv(calls);
    }

    return JSON.stringify(calls, null, 2);
  }

  /**
   * Format calls as CSV
   */
  private formatAsCsv(calls: Call[]): string {
    const headers = [
      'id', 'agentId', 'direction', 'channel', 'status', 
      'from', 'to', 'startedAt', 'endedAt', 'duration'
    ];

    const rows = calls.map(call => [
      call.id,
      call.agentId,
      call.direction,
      call.channel,
      call.status,
      call.from || '',
      call.to || '',
      call.startedAt.toISOString(),
      call.endedAt?.toISOString() || '',
      call.duration?.toString() || '',
    ]);

    return [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
  }

  /**
   * Get daily call summary
   */
  getDailySummary(date: Date): {
    date: string;
    totalCalls: number;
    completedCalls: number;
    averageDuration: number;
    uniqueCallers: number;
  } {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const calls = dataStore.getAllCalls().filter(
      call => call.startedAt >= startOfDay && call.startedAt <= endOfDay
    );

    const completedCalls = calls.filter(c => c.status === 'completed');
    const uniqueCallers = new Set(calls.map(c => c.from).filter(Boolean)).size;

    const totalDuration = completedCalls.reduce((sum, c) => sum + (c.duration || 0), 0);
    const averageDuration = completedCalls.length > 0 
      ? totalDuration / completedCalls.length 
      : 0;

    return {
      date: startOfDay.toISOString().split('T')[0],
      totalCalls: calls.length,
      completedCalls: completedCalls.length,
      averageDuration,
      uniqueCallers,
    };
  }
}

export const analyticsService = new AnalyticsService();
export default analyticsService;
