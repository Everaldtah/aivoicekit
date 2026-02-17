import { v4 as uuidv4 } from 'uuid';
import dataStore from '../../stores';
import agentManager from '../agent-manager';
import conversationEngine from '../conversation-engine';
import { Call, WebhookPayload, WebhookEvent, AppError, ErrorCode } from '../../types';
import logger from '../../utils/logger';

/**
 * Supported webhook providers
 */
export type WebhookProvider = 'twilio' | 'telnyx' | 'signalwire' | 'vonage' | 'generic';

interface IncomingCallData {
  from: string;
  to: string;
  callSid?: string;
  provider: WebhookProvider;
  metadata?: Record<string, unknown>;
}

interface WebhookHandlerResult {
  success: boolean;
  action: string;
  data?: Record<string, unknown>;
  error?: string;
}

/**
 * Webhooks Service - Handle incoming calls from various providers
 */
class WebhooksService {
  /**
   * Handle incoming voice webhook
   */
  async handleIncomingCall(data: IncomingCallData): Promise<WebhookHandlerResult> {
    logger.info('Incoming call received', { from: data.from, to: data.to, provider: data.provider });

    try {
      // Find agent by phone number
      const agent = this.findAgentByPhoneNumber(data.to);
      
      if (!agent) {
        logger.warn('No agent found for phone number', { to: data.to });
        return {
          success: false,
          action: 'reject',
          error: 'No agent configured for this number',
        };
      }

      if (agent.status !== 'active') {
        logger.warn('Agent not active', { agentId: agent.id, status: agent.status });
        return {
          success: false,
          action: 'reject',
          error: 'Agent is not active',
        };
      }

      // Create call record
      const call: Call = {
        id: uuidv4(),
        agentId: agent.id,
        direction: 'inbound',
        channel: 'phone',
        status: 'ringing',
        from: data.from,
        to: data.to,
        startedAt: new Date(),
        metadata: {
          provider: data.provider,
          callSid: data.callSid,
          ...data.metadata,
        },
      };

      dataStore.createCall(call);

      // Initialize conversation
      conversationEngine.initializeConversation(call.id, agent);

      // Send webhook notification to agent's webhook URL if configured
      if (agent.webhookUrl) {
        await this.sendWebhook(agent.webhookUrl, {
          event: 'call.initiated',
          timestamp: new Date(),
          data: {
            callId: call.id,
            agentId: agent.id,
            from: data.from,
            to: data.to,
          },
        });
      }

      logger.info('Incoming call processed', { callId: call.id, agentId: agent.id });

      // Return response for the call
      const greeting = conversationEngine.getGreeting(agent);
      
      return {
        success: true,
        action: 'answer',
        data: {
          callId: call.id,
          agentId: agent.id,
          greeting,
          voiceConfig: agent.voiceConfig,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error('Failed to handle incoming call', { error: errorMessage });
      
      return {
        success: false,
        action: 'error',
        error: errorMessage,
      };
    }
  }

  /**
   * Handle call status update webhook
   */
  async handleCallStatus(
    callId: string,
    status: Call['status'],
    metadata?: Record<string, unknown>
  ): Promise<WebhookHandlerResult> {
    logger.info('Call status update received', { callId, status });

    try {
      const call = dataStore.getCall(callId);
      
      if (!call) {
        throw new AppError(ErrorCode.CALL_NOT_FOUND, `Call ${callId} not found`, 404);
      }

      // Update call status
      const updates: Partial<Call> = {
        status,
        metadata: { ...call.metadata, ...metadata },
      };

      // Handle call end
      if (status === 'completed' || status === 'failed' || status === 'no-answer') {
        updates.endedAt = new Date();
        updates.duration = Math.floor(
          (updates.endedAt.getTime() - call.startedAt.getTime()) / 1000
        );
        
        // End conversation
        conversationEngine.endConversation(callId);
      }

      dataStore.updateCall(callId, updates);

      // Send webhook notification
      const agent = agentManager.getAgent(call.agentId);
      if (agent.webhookUrl) {
        const event: WebhookEvent = status === 'completed' 
          ? 'call.ended' 
          : status === 'failed' 
            ? 'call.failed' 
            : 'call.answered';

        await this.sendWebhook(agent.webhookUrl, {
          event,
          timestamp: new Date(),
          data: {
            callId,
            status,
            duration: updates.duration,
          },
        });
      }

      return {
        success: true,
        action: 'status_updated',
        data: { callId, status, duration: updates.duration },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error('Failed to update call status', { callId, error: errorMessage });
      
      return {
        success: false,
        action: 'error',
        error: errorMessage,
      };
    }
  }

  /**
   * Handle audio input from a call (for STT processing)
   */
  async handleAudioInput(
    callId: string,
    audioData: Buffer | string
  ): Promise<WebhookHandlerResult> {
    logger.debug('Audio input received', { callId, dataType: typeof audioData });

    try {
      const call = dataStore.getCall(callId);
      
      if (!call) {
        throw new AppError(ErrorCode.CALL_NOT_FOUND, `Call ${callId} not found`, 404);
      }

      const agent = agentManager.getAgent(call.agentId);
      
      // Import STT service (done here to avoid circular dependency)
      const { sttService } = await import('../stt');
      
      // Transcribe audio
      const sttResult = await sttService.transcribe(audioData, agent.sttConfig);
      
      if (!sttResult.success || !sttResult.transcript) {
        return {
          success: false,
          action: 'error',
          error: sttResult.error || 'Transcription failed',
        };
      }

      // Process with conversation engine
      const result = await conversationEngine.processInput(callId, sttResult.transcript, agent);
      
      // Import TTS service
      const { ttsService } = await import('../tts');
      
      // Convert response to speech
      const ttsResult = await ttsService.synthesize(result.response, agent.voiceConfig);
      
      return {
        success: true,
        action: result.shouldEnd ? 'hangup' : 'speak',
        data: {
          transcript: sttResult.transcript,
          response: result.response,
          intent: result.intent,
          audioUrl: ttsResult.audioUrl,
          shouldEnd: result.shouldEnd,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error('Failed to process audio input', { callId, error: errorMessage });
      
      return {
        success: false,
        action: 'error',
        error: errorMessage,
      };
    }
  }

  /**
   * Find agent by phone number
   */
  private findAgentByPhoneNumber(phoneNumber: string) {
    const agents = dataStore.getAllAgents();
    
    return agents.find(agent => 
      agent.phoneNumbers?.some(num => this.normalizePhoneNumber(num) === this.normalizePhoneNumber(phoneNumber))
    );
  }

  /**
   * Normalize phone number for comparison
   */
  private normalizePhoneNumber(phoneNumber: string): string {
    return phoneNumber.replace(/[^0-9]/g, '');
  }

  /**
   * Send webhook notification
   */
  private async sendWebhook(url: string, payload: WebhookPayload): Promise<void> {
    try {
      logger.debug('Sending webhook', { url, event: payload.event });
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'AIVoiceKit-Webhook/1.0',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        logger.warn('Webhook delivery failed', { 
          url, 
          status: response.status,
          event: payload.event 
        });
        return;
      }

      logger.info('Webhook delivered', { url, event: payload.event });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Webhook delivery error', { url, error: errorMessage });
    }
  }

  /**
   * Validate webhook signature (for security)
   * Provider-specific implementations would go here
   */
  validateSignature(
    provider: WebhookProvider,
    signature: string,
    payload: string,
    secret: string
  ): boolean {
    // In production, implement provider-specific signature validation
    // Example for Twilio:
    // const crypto = require('crypto');
    // const expectedSignature = crypto
    //   .createHmac('sha1', secret)
    //   .update(payload)
    //   .digest('base64');
    // return signature === expectedSignature;

    logger.debug('Webhook signature validation', { provider, signature });
    return true; // Mock: always valid
  }
}

export const webhooksService = new WebhooksService();
export default webhooksService;
