# AIVoiceKit

**Voice AI Platform for Building Voice Agents**

AIVoiceKit is a SaaS platform for creating, deploying, and managing AI-powered voice agents. Build phone bots, voice assistants, and conversational AI with ease.

## Features

- **Voice Agent Manager**: Create and configure voice agents
- **Conversation Engine**: Handle dialog flows, intents, responses
- **Multi-Provider TTS/STT**: Text-to-speech and speech-to-text integration
- **Phone Integration**: Handle inbound/outbound calls via webhooks
- **Real-time Transcripts**: Live call transcription
- **Analytics Dashboard**: Call logs, metrics, performance tracking

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 Frontend (Next.js)                       │
│  Dashboard │ Agents │ Builder │ Calls │ Analytics       │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│                 Backend API                              │
├─────────────────────────────────────────────────────────┤
│  Agent Manager │ Conversation Engine │ TTS │ STT        │
│  Call Handler │ Analytics │ Webhooks                    │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│                 Integrations                             │
│  Twilio │ ElevenLabs │ Deepgram │ OpenAI Whisper        │
└─────────────────────────────────────────────────────────┘
```

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **TTS**: ElevenLabs, Google TTS, AWS Polly
- **STT**: Deepgram, Whisper, Google Speech
- **Telephony**: Twilio, Vonage

## Getting Started

```bash
git clone https://github.com/Everaldtah/aivoicekit.git
cd aivoicekit

# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

## API Endpoints

### Agents
- `POST /api/agents` - Create voice agent
- `GET /api/agents` - List agents
- `GET /api/agents/:id` - Get agent details
- `PUT /api/agents/:id` - Update agent
- `DELETE /api/agents/:id` - Delete agent

### Calls
- `POST /api/agents/:id/call` - Initiate call
- `GET /api/calls` - List calls
- `GET /api/calls/:id` - Get call details

### Webhooks
- `POST /api/webhooks/voice` - Handle incoming calls

## License

MIT
