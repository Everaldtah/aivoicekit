import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { VoiceAgentManager } from './modules/agent-manager'
import { ConversationEngine } from './modules/conversation-engine'
import { TTSService } from './modules/tts'
import { STTService } from './modules/stt'
import { AnalyticsService } from './modules/analytics'

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(helmet())
app.use(cors())
app.use(express.json())

// Services
const agentManager = new VoiceAgentManager()
const conversationEngine = new ConversationEngine()
const ttsService = new TTSService()
const sttService = new STTService()
const analyticsService = new AnalyticsService()

// Seed demo data
agentManager.seedDemoAgents()

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ============ AGENTS ============

// List agents
app.get('/api/agents', (req, res) => {
  const agents = agentManager.findAll()
  res.json({ agents })
})

// Get agent
app.get('/api/agents/:id', (req, res) => {
  const agent = agentManager.findById(req.params.id)
  if (!agent) return res.status(404).json({ error: 'Agent not found' })
  res.json(agent)
})

// Create agent
app.post('/api/agents', (req, res) => {
  const agent = agentManager.create({
    id: crypto.randomUUID(),
    ...req.body,
    status: 'draft',
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  res.status(201).json(agent)
})

// Update agent
app.put('/api/agents/:id', (req, res) => {
  const agent = agentManager.update(req.params.id, {
    ...req.body,
    updatedAt: new Date(),
  })
  if (!agent) return res.status(404).json({ error: 'Agent not found' })
  res.json(agent)
})

// Delete agent
app.delete('/api/agents/:id', (req, res) => {
  const deleted = agentManager.delete(req.params.id)
  if (!deleted) return res.status(404).json({ error: 'Agent not found' })
  res.status(204).send()
})

// Initiate call
app.post('/api/agents/:id/call', async (req, res) => {
  const agent = agentManager.findById(req.params.id)
  if (!agent) return res.status(404).json({ error: 'Agent not found' })
  
  const { to } = req.body
  const call = await agentManager.initiateCall(req.params.id, to)
  res.status(201).json(call)
})

// ============ CALLS ============

// List calls
app.get('/api/calls', (req, res) => {
  const { agentId, status, limit = 50 } = req.query
  let calls = agentManager.findAllCalls()
  
  if (agentId) {
    calls = calls.filter(c => c.agentId === agentId)
  }
  if (status) {
    calls = calls.filter(c => c.status === status)
  }
  
  res.json({ calls: calls.slice(0, Number(limit)), total: calls.length })
})

// Get call details
app.get('/api/calls/:id', (req, res) => {
  const call = agentManager.findCallById(req.params.id)
  if (!call) return res.status(404).json({ error: 'Call not found' })
  res.json(call)
})

// Get call transcript
app.get('/api/calls/:id/transcript', (req, res) => {
  const transcript = agentManager.getTranscript(req.params.id)
  res.json({ transcript })
})

// ============ WEBHOOKS ============

// Voice webhook (for Twilio etc)
app.post('/api/webhooks/voice', async (req, res) => {
  const { From, To, CallSid } = req.body
  
  // Find agent by phone number
  const agent = agentManager.findByPhoneNumber(To)
  if (!agent) {
    return res.type('text/xml').send(`<Response><Say>Agent not found</Say></Response>`)
  }
  
  // Create call record
  const call = agentManager.createCall({
    id: CallSid || crypto.randomUUID(),
    agentId: agent.id,
    direction: 'inbound',
    status: 'in-progress',
    from: From,
    to: To,
    startedAt: new Date(),
  })
  
  // Generate greeting
  const greeting = await ttsService.synthesize(agent.prompts.greeting, agent.voice)
  
  res.type('text/xml').send(`
    <Response>
      <Say voice="alice">${agent.prompts.greeting}</Say>
      <Gather input="speech" action="/api/webhooks/speech" method="POST">
        <Say>Please speak after the tone.</Say>
      </Gather>
    </Response>
  `)
})

// Speech webhook
app.post('/api/webhooks/speech', async (req, res) => {
  const { SpeechResult, CallSid } = req.body
  
  // Get conversation response
  const response = await conversationEngine.processSpeech(CallSid, SpeechResult)
  
  res.type('text/xml').send(`
    <Response>
      <Say voice="alice">${response}</Say>
      <Gather input="speech" action="/api/webhooks/speech" method="POST">
        <Say>Go ahead.</Say>
      </Gather>
    </Response>
  `)
})

// ============ ANALYTICS ============

app.get('/api/analytics/overview', (req, res) => {
  const analytics = analyticsService.getOverview()
  res.json(analytics)
})

app.get('/api/analytics/agents/:id', (req, res) => {
  const analytics = analyticsService.getAgentAnalytics(req.params.id)
  res.json(analytics)
})

// Start server
app.listen(PORT, () => {
  console.log(`AIVoiceKit API running on port ${PORT}`)
})

export default app
