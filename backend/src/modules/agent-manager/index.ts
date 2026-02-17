import { v4 as uuidv4 } from 'uuid';
import dataStore from '../../stores';
import {
  Agent,
  CreateAgentRequest,
  UpdateAgentRequest,
  AppError,
  ErrorCode,
  VoiceConfig,
  STTConfig,
  ConversationConfig,
} from '../../types';
import logger from '../../utils/logger';

// Default configurations
const DEFAULT_VOICE_CONFIG: VoiceConfig = {
  provider: 'mock',
  voiceId: 'default',
  language: 'en-US',
  speed: 1.0,
  pitch: 1.0,
};

const DEFAULT_STT_CONFIG: STTConfig = {
  provider: 'mock',
  language: 'en-US',
  model: 'default',
};

const DEFAULT_CONVERSATION_CONFIG: ConversationConfig = {
  greeting: 'Hello! How can I assist you today?',
  systemPrompt: 'You are a helpful voice assistant.',
  maxTurns: 50,
  timeout: 300, // 5 minutes
  fallbackResponse: "I'm sorry, I didn't understand that. Could you please repeat?",
};

class AgentManager {
  /**
   * Create a new voice agent
   */
  createAgent(request: CreateAgentRequest): Agent {
    const now = new Date();
    
    const agent: Agent = {
      id: uuidv4(),
      name: request.name,
      description: request.description || '',
      status: 'draft',
      voiceConfig: {
        ...DEFAULT_VOICE_CONFIG,
        ...request.voiceConfig,
      },
      sttConfig: {
        ...DEFAULT_STT_CONFIG,
        ...request.sttConfig,
      },
      conversationConfig: {
        ...DEFAULT_CONVERSATION_CONFIG,
        ...request.conversationConfig,
      },
      phoneNumbers: request.phoneNumbers || [],
      webhookUrl: request.webhookUrl,
      metadata: request.metadata || {},
      createdAt: now,
      updatedAt: now,
    };

    dataStore.createAgent(agent);
    
    logger.info('Agent created', { agentId: agent.id, name: agent.name });
    
    return agent;
  }

  /**
   * Get an agent by ID
   */
  getAgent(id: string): Agent {
    const agent = dataStore.getAgent(id);
    
    if (!agent) {
      throw new AppError(
        ErrorCode.AGENT_NOT_FOUND,
        `Agent with ID ${id} not found`,
        404
      );
    }
    
    return agent;
  }

  /**
   * List all agents with optional filtering
   */
  listAgents(options?: {
    status?: string;
    page?: number;
    limit?: number;
  }): { agents: Agent[]; total: number } {
    let agents = dataStore.getAllAgents();
    
    // Filter by status if provided
    if (options?.status) {
      agents = agents.filter(a => a.status === options.status);
    }
    
    // Sort by creation date (newest first)
    agents.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    const total = agents.length;
    
    // Apply pagination
    if (options?.page !== undefined && options?.limit !== undefined) {
      const start = (options.page - 1) * options.limit;
      agents = agents.slice(start, start + options.limit);
    }
    
    return { agents, total };
  }

  /**
   * Update an agent
   */
  updateAgent(id: string, request: UpdateAgentRequest): Agent {
    const existingAgent = this.getAgent(id);
    
    // Merge nested configs if provided
    const updates: Partial<Agent> = {
      ...request,
      voiceConfig: request.voiceConfig
        ? { ...existingAgent.voiceConfig, ...request.voiceConfig }
        : undefined,
      sttConfig: request.sttConfig
        ? { ...existingAgent.sttConfig, ...request.sttConfig }
        : undefined,
      conversationConfig: request.conversationConfig
        ? { ...existingAgent.conversationConfig, ...request.conversationConfig }
        : undefined,
    };
    
    const updatedAgent = dataStore.updateAgent(id, updates);
    
    if (!updatedAgent) {
      throw new AppError(
        ErrorCode.INTERNAL_ERROR,
        'Failed to update agent',
        500
      );
    }
    
    logger.info('Agent updated', { agentId: id });
    
    return updatedAgent;
  }

  /**
   * Delete an agent
   */
  deleteAgent(id: string): void {
    const agent = this.getAgent(id);
    
    // Check for active calls
    const activeCalls = dataStore.getCallsByAgent(id).filter(
      call => call.status === 'in-progress' || call.status === 'ringing'
    );
    
    if (activeCalls.length > 0) {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Cannot delete agent with active calls',
        400,
        { activeCalls: activeCalls.length }
      );
    }
    
    dataStore.deleteAgent(id);
    
    logger.info('Agent deleted', { agentId: id, name: agent.name });
  }

  /**
   * Activate an agent
   */
  activateAgent(id: string): Agent {
    return this.updateAgent(id, { status: 'active' });
  }

  /**
   * Deactivate an agent
   */
  deactivateAgent(id: string): Agent {
    return this.updateAgent(id, { status: 'inactive' });
  }

  /**
   * Get agent statistics
   */
  getAgentStats(id: string): {
    totalCalls: number;
    activeCalls: number;
    lastCall?: Date;
  } {
    const calls = dataStore.getCallsByAgent(id);
    const activeCalls = calls.filter(
      c => c.status === 'in-progress' || c.status === 'ringing'
    );
    const completedCalls = calls.filter(c => c.status === 'completed');
    
    const lastCall = completedCalls.length > 0
      ? new Date(Math.max(...completedCalls.map(c => c.startedAt.getTime())))
      : undefined;
    
    return {
      totalCalls: calls.length,
      activeCalls: activeCalls.length,
      lastCall,
    };
  }
}

export const agentManager = new AgentManager();
export default agentManager;
