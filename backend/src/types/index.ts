// ============================================
// Voice Agent Types
// ============================================

export type AgentStatus = 'active' | 'inactive' | 'draft';
export type VoiceProvider = 'elevenlabs' | 'openai' | 'google' | 'aws' | 'mock';
export type STTProvider = 'openai' | 'google' | 'aws' | 'deepgram' | 'mock';

export interface VoiceConfig {
  provider: VoiceProvider;
  voiceId: string;
  language: string;
  speed?: number;
  pitch?: number;
}

export interface STTConfig {
  provider: STTProvider;
  language: string;
  model?: string;
}

export interface ConversationConfig {
  greeting: string;
  systemPrompt: string;
  maxTurns: number;
  timeout: number; // seconds
  fallbackResponse: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  status: AgentStatus;
  voiceConfig: VoiceConfig;
  sttConfig: STTConfig;
  conversationConfig: ConversationConfig;
  phoneNumbers?: string[];
  webhookUrl?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateAgentRequest {
  name: string;
  description?: string;
  voiceConfig?: Partial<VoiceConfig>;
  sttConfig?: Partial<STTConfig>;
  conversationConfig?: Partial<ConversationConfig>;
  phoneNumbers?: string[];
  webhookUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateAgentRequest {
  name?: string;
  description?: string;
  status?: AgentStatus;
  voiceConfig?: Partial<VoiceConfig>;
  sttConfig?: Partial<STTConfig>;
  conversationConfig?: Partial<ConversationConfig>;
  phoneNumbers?: string[];
  webhookUrl?: string;
  metadata?: Record<string, unknown>;
}

// ============================================
// Call Types
// ============================================

export type CallStatus = 'initiated' | 'ringing' | 'in-progress' | 'completed' | 'failed' | 'no-answer';
export type CallDirection = 'inbound' | 'outbound';
export type CallChannel = 'phone' | 'web' | 'sip';

export interface Call {
  id: string;
  agentId: string;
  direction: CallDirection;
  channel: CallChannel;
  status: CallStatus;
  from?: string;
  to?: string;
  startedAt: Date;
  endedAt?: Date;
  duration?: number; // seconds
  recordingUrl?: string;
  metadata: Record<string, unknown>;
}

export interface TranscriptEntry {
  id: string;
  callId: string;
  speaker: 'agent' | 'caller' | 'system';
  text: string;
  audioUrl?: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

// ============================================
// Conversation State Types
// ============================================

export type ConversationState = 'idle' | 'listening' | 'processing' | 'speaking' | 'ended';

export interface ConversationContext {
  callId: string;
  agentId: string;
  state: ConversationState;
  turnCount: number;
  history: TranscriptEntry[];
  variables: Record<string, unknown>;
  intent?: string;
  entities?: Record<string, unknown>;
  lastActivity: Date;
}

// ============================================
// TTS/STT Response Types
// ============================================

export interface TTSResponse {
  success: boolean;
  audioUrl?: string;
  audioBuffer?: Buffer;
  duration?: number;
  error?: string;
}

export interface STTResponse {
  success: boolean;
  transcript?: string;
  confidence?: number;
  language?: string;
  error?: string;
}

// ============================================
// Analytics Types
// ============================================

export interface CallMetrics {
  totalCalls: number;
  completedCalls: number;
  failedCalls: number;
  averageDuration: number;
  totalDuration: number;
  callsByStatus: Record<CallStatus, number>;
  callsByDirection: Record<CallDirection, number>;
  callsByAgent: Record<string, number>;
}

export interface AgentAnalytics {
  agentId: string;
  totalCalls: number;
  successRate: number;
  averageDuration: number;
  averageTurns: number;
  topIntents: Array<{ intent: string; count: number }>;
}

// ============================================
// Webhook Types
// ============================================

export type WebhookEvent = 
  | 'call.initiated'
  | 'call.ringing'
  | 'call.answered'
  | 'call.ended'
  | 'call.failed'
  | 'transcript.created'
  | 'recording.available';

export interface WebhookPayload {
  event: WebhookEvent;
  timestamp: Date;
  data: Record<string, unknown>;
}

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

// ============================================
// Error Types
// ============================================

export enum ErrorCode {
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  AGENT_NOT_FOUND = 'AGENT_NOT_FOUND',
  CALL_NOT_FOUND = 'CALL_NOT_FOUND',
  INVALID_STATUS = 'INVALID_STATUS',
  TTS_ERROR = 'TTS_ERROR',
  STT_ERROR = 'STT_ERROR',
  WEBHOOK_ERROR = 'WEBHOOK_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public statusCode: number = 400,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}
