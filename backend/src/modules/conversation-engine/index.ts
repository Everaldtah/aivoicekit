import { v4 as uuidv4 } from 'uuid';
import dataStore from '../../stores';
import {
  ConversationContext,
  ConversationState,
  TranscriptEntry,
  Agent,
  AppError,
  ErrorCode,
} from '../../types';
import logger from '../../utils/logger';

interface IntentResult {
  intent: string;
  confidence: number;
  entities: Record<string, unknown>;
}

interface ProcessResult {
  response: string;
  shouldEnd: boolean;
  intent?: string;
  action?: string;
}

class ConversationEngine {
  /**
   * Initialize a new conversation context for a call
   */
  initializeConversation(callId: string, agent: Agent): ConversationContext {
    const context: ConversationContext = {
      callId,
      agentId: agent.id,
      state: 'idle',
      turnCount: 0,
      history: [],
      variables: {},
      lastActivity: new Date(),
    };

    dataStore.createConversation(context);
    
    logger.info('Conversation initialized', { callId, agentId: agent.id });
    
    return context;
  }

  /**
   * Get conversation context for a call
   */
  getConversation(callId: string): ConversationContext {
    const context = dataStore.getConversation(callId);
    
    if (!context) {
      throw new AppError(
        ErrorCode.NOT_FOUND,
        `Conversation not found for call ${callId}`,
        404
      );
    }
    
    return context;
  }

  /**
   * Update conversation state
   */
  updateState(callId: string, state: ConversationState): ConversationContext {
    const context = dataStore.updateConversation(callId, { state });
    
    if (!context) {
      throw new AppError(
        ErrorCode.NOT_FOUND,
        `Conversation not found for call ${callId}`,
        404
      );
    }
    
    logger.debug('Conversation state updated', { callId, state });
    
    return context;
  }

  /**
   * Process user input and generate response
   * This is where the NLU/NLP processing would happen
   */
  async processInput(
    callId: string,
    userInput: string,
    agent: Agent
  ): Promise<ProcessResult> {
    const context = this.getConversation(callId);
    const { conversationConfig } = agent;

    // Check turn limit
    if (context.turnCount >= conversationConfig.maxTurns) {
      return {
        response: 'Thank you for your call. Goodbye!',
        shouldEnd: true,
        intent: 'end_call',
      };
    }

    // Add user message to history
    await this.addTranscriptEntry(callId, 'caller', userInput);

    // Update state to processing
    this.updateState(callId, 'processing');

    // Detect intent (mock implementation - would use NLU in production)
    const intentResult = this.detectIntent(userInput, context);
    
    // Generate response based on intent and context
    const response = await this.generateResponse(
      userInput,
      intentResult,
      agent,
      context
    );

    // Add agent response to history
    await this.addTranscriptEntry(callId, 'agent', response);

    // Update conversation context
    const newTurnCount = context.turnCount + 1;
    const shouldEnd = this.shouldEndConversation(intentResult, newTurnCount, conversationConfig.maxTurns);

    dataStore.updateConversation(callId, {
      turnCount: newTurnCount,
      intent: intentResult.intent,
      entities: intentResult.entities,
      state: shouldEnd ? 'ended' : 'speaking',
    });

    return {
      response,
      shouldEnd,
      intent: intentResult.intent,
    };
  }

  /**
   * Detect intent from user input
   * Mock implementation - in production, use an NLU service like Dialogflow, Rasa, or OpenAI
   */
  private detectIntent(input: string, context: ConversationContext): IntentResult {
    const lowerInput = input.toLowerCase();

    // Simple keyword-based intent detection
    const intents: Array<{ patterns: string[]; intent: string }> = [
      { patterns: ['bye', 'goodbye', 'hang up', 'end call', 'that\'s all'], intent: 'end_call' },
      { patterns: ['speak to', 'transfer', 'human', 'operator', 'agent'], intent: 'transfer' },
      { patterns: ['help', 'assist', 'support', 'what can you'], intent: 'help' },
      { patterns: ['account', 'balance', 'statement'], intent: 'account_info' },
      { patterns: ['bill', 'payment', 'invoice', 'pay'], intent: 'billing' },
      { patterns: ['schedule', 'appointment', 'book', 'reserve'], intent: 'scheduling' },
      { patterns: ['yes', 'yeah', 'sure', 'okay', 'correct'], intent: 'affirm' },
      { patterns: ['no', 'nope', 'never', 'wrong'], intent: 'deny' },
    ];

    for (const { patterns, intent } of intents) {
      if (patterns.some(pattern => lowerInput.includes(pattern))) {
        return {
          intent,
          confidence: 0.85,
          entities: this.extractEntities(input),
        };
      }
    }

    // Default to unknown intent
    return {
      intent: 'unknown',
      confidence: 0.5,
      entities: {},
    };
  }

  /**
   * Extract entities from input
   * Mock implementation
   */
  private extractEntities(input: string): Record<string, unknown> {
    const entities: Record<string, unknown> = {};

    // Extract phone numbers
    const phoneMatch = input.match(/\d{10}|\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/);
    if (phoneMatch) {
      entities['phone'] = phoneMatch[0];
    }

    // Extract email addresses
    const emailMatch = input.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) {
      entities['email'] = emailMatch[0];
    }

    // Extract dates (simple patterns)
    const datePatterns = [
      /tomorrow/i,
      /today/i,
      /next (monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
      /\d{1,2}\/\d{1,2}\/\d{2,4}/,
    ];
    
    for (const pattern of datePatterns) {
      const match = input.match(pattern);
      if (match) {
        entities['date'] = match[0];
        break;
      }
    }

    return entities;
  }

  /**
   * Generate response based on intent and context
   * Mock implementation - in production, use LLM or predefined responses
   */
  private async generateResponse(
    input: string,
    intentResult: IntentResult,
    agent: Agent,
    context: ConversationContext
  ): Promise<string> {
    const { conversationConfig } = agent;
    
    // Predefined responses for common intents
    const responses: Record<string, string> = {
      end_call: 'Thank you for calling. Have a great day!',
      transfer: 'Let me transfer you to a human agent. Please hold.',
      help: 'I can help you with account information, billing, scheduling, and more. What would you like assistance with?',
      account_info: 'I can help you with your account. For security purposes, could you please verify your phone number?',
      billing: 'I can help you with billing questions. Would you like to know your current balance or make a payment?',
      scheduling: 'I can help you schedule an appointment. What date works best for you?',
      affirm: 'Great! How else can I assist you today?',
      deny: 'I understand. Let me try to help in a different way. Could you tell me more about what you need?',
      unknown: conversationConfig.fallbackResponse,
    };

    let response = responses[intentResult.intent] || responses.unknown;

    // In production, you would:
    // 1. Use the systemPrompt to guide an LLM
    // 2. Consider conversation history for context
    // 3. Apply persona and tone settings
    // 4. Handle dynamic content based on entities

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 100));

    return response;
  }

  /**
   * Determine if conversation should end
   */
  private shouldEndConversation(
    intentResult: IntentResult,
    turnCount: number,
    maxTurns: number
  ): boolean {
    // End on explicit end intent
    if (intentResult.intent === 'end_call') {
      return true;
    }

    // End on transfer (handled by external system)
    if (intentResult.intent === 'transfer') {
      return true;
    }

    // End on max turns
    if (turnCount >= maxTurns) {
      return true;
    }

    return false;
  }

  /**
   * Add a transcript entry for a call
   */
  private async addTranscriptEntry(
    callId: string,
    speaker: 'agent' | 'caller' | 'system',
    text: string
  ): Promise<TranscriptEntry> {
    const entry: TranscriptEntry = {
      id: uuidv4(),
      callId,
      speaker,
      text,
      timestamp: new Date(),
    };

    dataStore.addTranscriptEntry(entry);
    
    logger.debug('Transcript entry added', { callId, speaker, text: text.substring(0, 50) });
    
    return entry;
  }

  /**
   * Get greeting message for a call
   */
  getGreeting(agent: Agent): string {
    return agent.conversationConfig.greeting;
  }

  /**
   * End conversation and clean up
   */
  endConversation(callId: string): void {
    const context = dataStore.getConversation(callId);
    
    if (context) {
      dataStore.updateConversation(callId, { state: 'ended' });
      logger.info('Conversation ended', { callId, totalTurns: context.turnCount });
    }
  }

  /**
   * Set a conversation variable
   */
  setVariable(callId: string, key: string, value: unknown): void {
    const context = this.getConversation(callId);
    const variables = { ...context.variables, [key]: value };
    dataStore.updateConversation(callId, { variables });
  }

  /**
   * Get a conversation variable
   */
  getVariable(callId: string, key: string): unknown {
    const context = this.getConversation(callId);
    return context.variables[key];
  }
}

export const conversationEngine = new ConversationEngine();
export default conversationEngine;
