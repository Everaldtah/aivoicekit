# AIVoiceKit Architecture

## Overview

AIVoiceKit is a platform for building voice AI agents - enabling creation of phone bots, voice assistants, and conversational AI.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Frontend (Next.js)                               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │Dashboard │ │  Agents  │ │  Builder │ │  Calls   │ │Analytics │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           API Gateway                                    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  Authentication │ Rate Limiting │ Webhook Handler │ Streaming   │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        Core Services                                     │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐    │
│  │    Voice     │ │ Conversation │ │     TTS      │ │     STT      │    │
│  │   Agent      │ │   Engine     │ │   Service    │ │   Service    │    │
│  │   Manager    │ │              │ │              │ │              │    │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘    │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐    │
│  │    Call      │ │  Transcript  │ │  Analytics   │ │   Billing    │    │
│  │   Handler    │ │   Storage    │ │   Service    │ │   Service    │    │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        Integrations                                      │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Twilio    │ │  ElevenLabs │ │   Deepgram  │ │    LLM      │        │
│  │  (Telephony)│ │    (TTS)    │ │    (STT)    │ │  (GPT/etc)  │        │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Voice Agent Manager

```typescript
interface VoiceAgent {
  id: string
  name: string
  description?: string
  voice: {
    provider: 'elevenlabs' | 'google' | 'aws'
    voiceId: string
    language: string
  }
  prompts: {
    system: string
    greeting: string
    fallback: string
  }
  conversation: {
    model: string
    temperature: number
    maxTokens: number
  }
  phone?: {
    phoneNumber: string
    webhookUrl: string
  }
  status: 'draft' | 'active' | 'paused'
  createdAt: Date
  updatedAt: Date
}
```

### 2. Conversation Engine

Manages dialog flow and state.

```typescript
interface Conversation {
  id: string
  agentId: string
  callId?: string
  messages: Message[]
  context: Record<string, any>
  status: 'active' | 'completed' | 'failed'
}

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  audioUrl?: string
}
```

### 3. Call Handler

```typescript
interface Call {
  id: string
  agentId: string
  direction: 'inbound' | 'outbound'
  status: 'ringing' | 'in-progress' | 'completed' | 'failed'
  from: string
  to: string
  duration: number
  recordingUrl?: string
  transcript?: TranscriptSegment[]
  startedAt: Date
  endedAt?: Date
}
```

### 4. Analytics

```typescript
interface CallMetrics {
  agentId: string
  period: string
  totalCalls: number
  avgDuration: number
  successRate: number
  avgSentiment: number
  peakHours: number[]
}
```

## Database Schema

```sql
-- Voice Agents
CREATE TABLE voice_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  voice_config JSONB NOT NULL,
  prompts JSONB NOT NULL,
  conversation_config JSONB,
  phone_config JSONB,
  status VARCHAR(50) DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Calls
CREATE TABLE calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID REFERENCES voice_agents(id),
  direction VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  from_number VARCHAR(50),
  to_number VARCHAR(50),
  duration INTEGER DEFAULT 0,
  recording_url VARCHAR(500),
  started_at TIMESTAMP DEFAULT NOW(),
  ended_at TIMESTAMP
);

-- Transcripts
CREATE TABLE transcripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID REFERENCES calls(id),
  speaker VARCHAR(50),
  text TEXT NOT NULL,
  confidence DECIMAL(3,2),
  timestamp DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Analytics
CREATE TABLE call_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID REFERENCES voice_agents(id),
  call_id UUID REFERENCES calls(id),
  sentiment VARCHAR(50),
  intent VARCHAR(100),
  resolution BOOLEAN,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_calls_agent ON calls(agent_id);
CREATE INDEX idx_transcripts_call ON transcripts(call_id);
```

## API Design

### REST Endpoints

#### Agents
- `POST /api/agents` - Create voice agent
- `GET /api/agents` - List agents
- `GET /api/agents/:id` - Get agent
- `PUT /api/agents/:id` - Update agent
- `DELETE /api/agents/:id` - Delete agent

#### Calls
- `POST /api/agents/:id/call` - Initiate outbound call
- `GET /api/calls` - List calls
- `GET /api/calls/:id` - Get call details
- `GET /api/calls/:id/transcript` - Get transcript
- `GET /api/calls/:id/recording` - Get recording

#### Webhooks
- `POST /api/webhooks/voice` - Handle incoming calls (Twilio)
- `POST /api/webhooks/status` - Call status updates

#### Analytics
- `GET /api/analytics/overview` - Dashboard metrics
- `GET /api/analytics/agents/:id` - Agent-specific metrics

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL
- **TTS**: ElevenLabs, Google TTS
- **STT**: Deepgram, Whisper
- **Telephony**: Twilio
- **LLM**: OpenAI, Anthropic

## Pricing Model

1. **Starter**: 100 mins/month - $29
2. **Pro**: 1,000 mins/month - $99
3. **Business**: 10,000 mins/month - $499
4. **Enterprise**: Custom

Overage: $0.10/minute
