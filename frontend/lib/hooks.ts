import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Agent, Call } from './types';

// Theme Store
interface ThemeState {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'dark',
      toggleTheme: () =>
        set((state) => {
          const newTheme = state.theme === 'light' ? 'dark' : 'light';
          if (typeof document !== 'undefined') {
            document.documentElement.classList.toggle('dark', newTheme === 'dark');
          }
          return { theme: newTheme };
        }),
      setTheme: (theme) => {
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', theme === 'dark');
        }
        set({ theme });
      },
    }),
    { name: 'theme-storage' }
  )
);

// Sidebar Store
interface SidebarState {
  collapsed: boolean;
  toggle: () => void;
  setCollapsed: (collapsed: boolean) => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  collapsed: false,
  toggle: () => set((state) => ({ collapsed: !state.collapsed })),
  setCollapsed: (collapsed) => set({ collapsed }),
}));

// Selected Agent Store (for Agent Builder)
interface AgentBuilderState {
  agent: Agent | null;
  isDirty: boolean;
  setAgent: (agent: Agent | null) => void;
  updateAgent: (updates: Partial<Agent>) => void;
  setDirty: (isDirty: boolean) => void;
  reset: () => void;
}

export const useAgentBuilderStore = create<AgentBuilderState>((set) => ({
  agent: null,
  isDirty: false,
  setAgent: (agent) => set({ agent, isDirty: false }),
  updateAgent: (updates) =>
    set((state) => ({
      agent: state.agent ? { ...state.agent, ...updates } : null,
      isDirty: true,
    })),
  setDirty: (isDirty) => set({ isDirty }),
  reset: () => set({ agent: null, isDirty: false }),
}));

// Call Store (for real-time updates)
interface CallState {
  activeCall: Call | null;
  recentCalls: Call[];
  setActiveCall: (call: Call | null) => void;
  addRecentCall: (call: Call) => void;
  updateRecentCall: (id: string, updates: Partial<Call>) => void;
}

export const useCallStore = create<CallState>((set) => ({
  activeCall: null,
  recentCalls: [],
  setActiveCall: (call) => set({ activeCall: call }),
  addRecentCall: (call) =>
    set((state) => ({
      recentCalls: [call, ...state.recentCalls].slice(0, 50),
    })),
  updateRecentCall: (id, updates) =>
    set((state) => ({
      recentCalls: state.recentCalls.map((call) =>
        call.id === id ? { ...call, ...updates } : call
      ),
      activeCall:
        state.activeCall?.id === id
          ? { ...state.activeCall, ...updates }
          : state.activeCall,
    })),
}));

// Notification Store
interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

interface NotificationState {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  addNotification: (notification) => {
    const id = Math.random().toString(36).substring(7);
    set((state) => ({
      notifications: [...state.notifications, { ...notification, id }],
    }));
    // Auto-remove after duration
    if (notification.duration !== 0) {
      setTimeout(() => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      }, notification.duration || 5000);
    }
  },
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
  clearAll: () => set({ notifications: [] }),
}));
