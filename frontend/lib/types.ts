// Types for AIVoiceKit Platform

export interface Agent {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive' | 'draft';
  voice: VoiceConfig;
  prompt: string;
  flow: FlowNode[];
  createdAt: string;
  updatedAt: string;
  totalCalls: number;
  avgDuration: number;
  successRate: number;
}

export interface VoiceConfig {
  provider: 'elevenlabs' | 'deepgram' | 'openai' | 'custom';
  voiceId: string;
  voiceName: string;
  stability: number;
  similarity: number;
  speed: number;
  pitch: number;
}

export interface Voice {
  id: string;
  name: string;
  provider: string;
  gender: 'male' | 'female' | 'neutral';
  language: string;
  preview_url?: string;
  labels?: string[];
}

export interface FlowNode {
  id: string;
  type: 'start' | 'message' | 'question' | 'condition' | 'action' | 'transfer' | 'end';
  label: string;
  data: Record<string, unknown>;
  next?: string;
  branches?: { condition: string; next: string }[];
  position: { x: number; y: number };
}

export interface Call {
  id: string;
  agentId: string;
  agentName: string;
  status: 'ongoing' | 'completed' | 'missed' | 'failed';
  direction: 'inbound' | 'outbound';
  phoneNumber: string;
  duration: number;
  startedAt: string;
  endedAt?: string;
  recordingUrl?: string;
  transcript?: TranscriptMessage[];
  sentiment?: 'positive' | 'neutral' | 'negative';
  summary?: string;
  metadata?: Record<string, unknown>;
}

export interface TranscriptMessage {
  id: string;
  role: 'agent' | 'user';
  content: string;
  timestamp: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  intent?: string;
}

export interface AnalyticsMetrics {
  totalCalls: number;
  totalMinutes: number;
  avgDuration: number;
  successRate: number;
  activeAgents: number;
  callsGrowth: number;
  minutesGrowth: number;
}

export interface ChartData {
  date: string;
  calls: number;
  minutes: number;
  success: number;
}

export interface AgentStats {
  agentId: string;
  agentName: string;
  calls: number;
  avgDuration: number;
  successRate: number;
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

export interface UsageMetrics {
  current: {
    calls: number;
    minutes: number;
    cost: number;
  };
  limit: {
    calls: number;
    minutes: number;
    cost: number;
  };
  period: {
    start: string;
    end: string;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'member' | 'viewer';
}

export interface Workspace {
  id: string;
  name: string;
  plan: 'free' | 'pro' | 'enterprise';
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  meta?: {
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
  };
}

export interface PaginatedParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

// WebSocket Events
export interface CallEvent {
  type: 'call_started' | 'call_ended' | 'transcript' | 'status_update';
  payload: Call | TranscriptMessage;
  timestamp: string;
}
