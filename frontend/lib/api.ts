import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';
import type {
  Agent,
  Call,
  Voice,
  AnalyticsMetrics,
  ChartData,
  AgentStats,
  UsageMetrics,
  ApiResponse,
  PaginatedParams,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Add auth token if available
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Handle unauthorized
          if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Generic request methods
  private async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  private async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  private async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  private async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }

  // Agents
  async getAgents(params?: PaginatedParams): Promise<ApiResponse<Agent[]>> {
    return this.get('/agents', { params });
  }

  async getAgent(id: string): Promise<Agent> {
    return this.get(`/agents/${id}`);
  }

  async createAgent(data: Partial<Agent>): Promise<Agent> {
    return this.post('/agents', data);
  }

  async updateAgent(id: string, data: Partial<Agent>): Promise<Agent> {
    return this.put(`/agents/${id}`, data);
  }

  async deleteAgent(id: string): Promise<void> {
    return this.delete(`/agents/${id}`);
  }

  async toggleAgentStatus(id: string, status: 'active' | 'inactive'): Promise<Agent> {
    return this.put(`/agents/${id}/status`, { status });
  }

  // Calls
  async getCalls(params?: PaginatedParams & { agentId?: string; status?: string }): Promise<ApiResponse<Call[]>> {
    return this.get('/calls', { params });
  }

  async getCall(id: string): Promise<Call> {
    return this.get(`/calls/${id}`);
  }

  async getCallTranscript(id: string): Promise<Call['transcript']> {
    return this.get(`/calls/${id}/transcript`);
  }

  async getCallRecording(id: string): Promise<{ url: string }> {
    return this.get(`/calls/${id}/recording`);
  }

  // Voices
  async getVoices(provider?: string): Promise<Voice[]> {
    return this.get('/voices', { params: { provider } });
  }

  async previewVoice(voiceId: string, text: string): Promise<{ audioUrl: string }> {
    return this.post('/voices/preview', { voiceId, text });
  }

  // Analytics
  async getMetrics(period?: '7d' | '30d' | '90d'): Promise<AnalyticsMetrics> {
    return this.get('/analytics/metrics', { params: { period } });
  }

  async getChartData(period?: '7d' | '30d' | '90d'): Promise<ChartData[]> {
    return this.get('/analytics/chart', { params: { period } });
  }

  async getAgentStats(period?: '7d' | '30d' | '90d'): Promise<AgentStats[]> {
    return this.get('/analytics/agents', { params: { period } });
  }

  // Usage
  async getUsage(): Promise<UsageMetrics> {
    return this.get('/usage');
  }

  // WebSocket connection
  createWebSocket(onMessage: (event: unknown) => void): WebSocket | null {
    if (typeof window === 'undefined') return null;
    
    const wsUrl = API_URL.replace('http', 'ws') + '/ws';
    const ws = new WebSocket(wsUrl);
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch (e) {
        console.error('Failed to parse WebSocket message:', e);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return ws;
  }
}

export const api = new ApiClient();
export default api;
