'use client';

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ArrowLeft,
  Save,
  Play,
  Settings,
  MessageSquare,
  Mic,
  GitBranch,
  TestTube,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { VoiceSelector } from '@/components/VoiceSelector';
import { FlowBuilder } from '@/components/FlowBuilder';
import { cn, generateId } from '@/lib/utils';
import type { Agent, VoiceConfig, FlowNode } from '@/lib/types';

type Tab = 'prompt' | 'voice' | 'flow';

const defaultFlow: FlowNode[] = [
  {
    id: 'start',
    type: 'start',
    label: 'Start',
    data: {},
    position: { x: 100, y: 100 },
    next: 'greeting',
  },
  {
    id: 'greeting',
    type: 'message',
    label: 'Greeting',
    data: { message: 'Hello! How can I help you today?' },
    position: { x: 100, y: 200 },
    next: 'question',
  },
  {
    id: 'question',
    type: 'question',
    label: 'Ask Question',
    data: { question: 'What would you like to know?', options: ['Product Info', 'Pricing', 'Support'] },
    position: { x: 100, y: 300 },
    next: 'end',
  },
  {
    id: 'end',
    type: 'end',
    label: 'End',
    data: { message: 'Thank you for calling!' },
    position: { x: 100, y: 400 },
  },
];

export default function AgentBuilder() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>('prompt');
  const [name, setName] = useState('New Agent');
  const [description, setDescription] = useState('');
  const [prompt, setPrompt] = useState(`You are a helpful voice assistant. Your role is to:
- Greet callers warmly
- Understand their needs
- Provide accurate information
- Be concise and professional

Always be polite and helpful.`);
  const [voice, setVoice] = useState<VoiceConfig>({
    provider: 'elevenlabs',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    voiceName: 'Rachel',
    stability: 0.5,
    similarity: 0.75,
    speed: 1.0,
    pitch: 1.0,
  });
  const [flow, setFlow] = useState<FlowNode[]>(defaultFlow);

  const createMutation = useMutation({
    mutationFn: (data: Partial<Agent>) => api.createAgent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });

  const handleSave = () => {
    createMutation.mutate({
      name,
      description,
      status: 'draft',
      prompt,
      voice,
      flow,
    });
  };

  const handleTest = () => {
    // Open test modal or initiate test call
    console.log('Testing agent...');
  };

  const tabs: { id: Tab; label: string; icon: typeof MessageSquare }[] = [
    { id: 'prompt', label: 'Prompt', icon: MessageSquare },
    { id: 'voice', label: 'Voice', icon: Mic },
    { id: 'flow', label: 'Conversation Flow', icon: GitBranch },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/agents"
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </Link>
          <div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-2xl font-bold text-slate-900 dark:text-white bg-transparent border-none outline-none focus:ring-0"
              placeholder="Agent Name"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="block text-slate-500 dark:text-slate-400 bg-transparent border-none outline-none focus:ring-0 text-sm mt-1"
              placeholder="Add a description..."
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleTest} className="btn-secondary gap-2">
            <TestTube className="w-4 h-4" />
            Test
          </button>
          <button
            onClick={handleSave}
            disabled={createMutation.isPending}
            className="btn-primary gap-2"
          >
            <Save className="w-4 h-4" />
            {createMutation.isPending ? 'Saving...' : 'Save Agent'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="card p-6">
        {activeTab === 'prompt' && (
          <div className="space-y-4">
            <div>
              <label className="label">System Prompt</label>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                Define how your agent should behave and respond to callers.
              </p>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={15}
                className="input font-mono text-sm resize-y min-h-[400px]"
                placeholder="Enter your system prompt..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <h4 className="font-medium text-slate-900 dark:text-white mb-2">
                  💡 Best Practices
                </h4>
                <ul className="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                  <li>• Be specific about the agent's role</li>
                  <li>• Include example responses</li>
                  <li>• Set clear boundaries</li>
                  <li>• Define fallback behaviors</li>
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <h4 className="font-medium text-slate-900 dark:text-white mb-2">
                  🎯 Key Elements
                </h4>
                <ul className="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                  <li>• Role definition</li>
                  <li>• Conversation goals</li>
                  <li>• Tone and style</li>
                  <li>• Handling edge cases</li>
                </ul>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <h4 className="font-medium text-slate-900 dark:text-white mb-2">
                  ⚡ Pro Tips
                </h4>
                <ul className="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                  <li>• Keep responses concise</li>
                  <li>• Use clear instructions</li>
                  <li>• Test thoroughly</li>
                  <li>• Iterate based on analytics</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'voice' && (
          <VoiceSelector value={voice} onChange={setVoice} />
        )}

        {activeTab === 'flow' && (
          <FlowBuilder value={flow} onChange={setFlow} />
        )}
      </div>
    </div>
  );
}
