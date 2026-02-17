import { Agent, Call, TranscriptEntry, ConversationContext } from '../types';

/**
 * In-memory data store for agents, calls, and transcripts
 * In production, this would be replaced with a database (PostgreSQL, MongoDB, etc.)
 */
class DataStore {
  private agents: Map<string, Agent> = new Map();
  private calls: Map<string, Call> = new Map();
  private transcripts: Map<string, TranscriptEntry[]> = new Map();
  private conversations: Map<string, ConversationContext> = new Map();
  
  // Agent operations
  createAgent(agent: Agent): Agent {
    this.agents.set(agent.id, agent);
    return agent;
  }

  getAgent(id: string): Agent | undefined {
    return this.agents.get(id);
  }

  getAllAgents(): Agent[] {
    return Array.from(this.agents.values());
  }

  updateAgent(id: string, updates: Partial<Agent>): Agent | undefined {
    const agent = this.agents.get(id);
    if (!agent) return undefined;
    
    const updatedAgent = {
      ...agent,
      ...updates,
      updatedAt: new Date(),
    };
    this.agents.set(id, updatedAgent);
    return updatedAgent;
  }

  deleteAgent(id: string): boolean {
    return this.agents.delete(id);
  }

  // Call operations
  createCall(call: Call): Call {
    this.calls.set(call.id, call);
    this.transcripts.set(call.id, []);
    return call;
  }

  getCall(id: string): Call | undefined {
    return this.calls.get(id);
  }

  getAllCalls(): Call[] {
    return Array.from(this.calls.values());
  }

  getCallsByAgent(agentId: string): Call[] {
    return this.getAllCalls().filter(call => call.agentId === agentId);
  }

  updateCall(id: string, updates: Partial<Call>): Call | undefined {
    const call = this.calls.get(id);
    if (!call) return undefined;
    
    const updatedCall = { ...call, ...updates };
    this.calls.set(id, updatedCall);
    return updatedCall;
  }

  // Transcript operations
  addTranscriptEntry(entry: TranscriptEntry): TranscriptEntry {
    const entries = this.transcripts.get(entry.callId) || [];
    entries.push(entry);
    this.transcripts.set(entry.callId, entries);
    return entry;
  }

  getTranscript(callId: string): TranscriptEntry[] {
    return this.transcripts.get(callId) || [];
  }

  // Conversation state operations
  createConversation(context: ConversationContext): ConversationContext {
    this.conversations.set(context.callId, context);
    return context;
  }

  getConversation(callId: string): ConversationContext | undefined {
    return this.conversations.get(callId);
  }

  updateConversation(callId: string, updates: Partial<ConversationContext>): ConversationContext | undefined {
    const context = this.conversations.get(callId);
    if (!context) return undefined;
    
    const updatedContext = { ...context, ...updates, lastActivity: new Date() };
    this.conversations.set(callId, updatedContext);
    return updatedContext;
  }

  deleteConversation(callId: string): boolean {
    return this.conversations.delete(callId);
  }

  getAllConversations(): ConversationContext[] {
    return Array.from(this.conversations.values());
  }

  // Utility methods
  clear(): void {
    this.agents.clear();
    this.calls.clear();
    this.transcripts.clear();
    this.conversations.clear();
  }

  // Analytics helpers
  getStats() {
    return {
      agents: this.agents.size,
      calls: this.calls.size,
      activeConversations: this.getAllConversations().filter(c => c.state !== 'ended').length,
    };
  }
}

// Export singleton instance
export const dataStore = new DataStore();
export default dataStore;
