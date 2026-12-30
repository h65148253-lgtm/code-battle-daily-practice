import { User, Question, Submission, FriendChallenge, NotificationItem } from '../types';

export type RealtimeEvent = {
  type: string;
  [key: string]: any;
};

type Listener = (event: RealtimeEvent) => void;

class RealtimeService {
  private ws: WebSocket | null = null;
  private listeners: Set<Listener> = new Set();
  private isConnected = false;
  private currentUserId: string | null = null;
  private reconnectTimer: any = null;
  private reconnectAttempts = 0;

  constructor() {
    this.connect();
  }

  public setUserId(id: string) {
    this.currentUserId = id;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'IDENTIFY', userId: id }));
    }
  }

  public connect() {
    if (typeof window === 'undefined') return;

    // Static hosting (GitHub Pages) has no /ws endpoint — avoid endless console errors
    if (window.location.hostname.endsWith('.github.io')) {
      this.isConnected = false;
      return;
    }

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    try {
      const isHttps = window.location.protocol === 'https:';
      let wsTarget = window.location.host;
      if (window.location.port === '5173') {
        wsTarget = `${window.location.hostname || 'localhost'}:3001`;
      }
      const wsUrl = `${isHttps ? 'wss' : 'ws'}://${wsTarget}/ws`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.emit({ type: 'CONNECTION_CHANGE', payload: { connected: true } });
        if (this.currentUserId) {
          this.ws?.send(JSON.stringify({ type: 'IDENTIFY', userId: this.currentUserId }));
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.emit(data);
        } catch (e) {
          console.warn('Invalid WS message', e);
        }
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.emit({ type: 'CONNECTION_CHANGE', payload: { connected: false } });
        this.reconnectAttempts += 1;
        if (this.reconnectAttempts <= 3 || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
          this.reconnectTimer = setTimeout(() => this.connect(), Math.min(3000 * this.reconnectAttempts, 15000));
        }
      };

      this.ws.onerror = () => {
        this.isConnected = false;
      };
    } catch (e) {
      this.reconnectAttempts += 1;
      if (this.reconnectAttempts <= 3) {
        this.reconnectTimer = setTimeout(() => this.connect(), 5000);
      }
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: any) {
    this.listeners.forEach((fn) => {
      try {
        fn(event);
      } catch (e) {
        console.error('Listener error', e);
      }
    });
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public async fetchServerState() {
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) return null;
    try {
      const res = await fetch('/api/state');
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        return await res.json();
      }
    } catch (e) {}
    return null;
  }

  public async assignQuestion(qData: any): Promise<Question | null> {
    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(qData),
      });
      if (res.ok) {
        const json = await res.json();
        return json.question;
      }
    } catch (e) {}
    return null;
  }

  public async updateQuestion(id: string, updates: any): Promise<boolean> {
    try {
      const res = await fetch(`/api/questions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      return res.ok;
    } catch (e) {}
    return false;
  }

  public async deleteQuestion(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/questions/${id}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch (e) {}
    return false;
  }

  public async submitCode(subData: any): Promise<Submission | null> {
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subData),
      });
      if (res.ok) {
        const json = await res.json();
        return json.submission;
      }
    } catch (e) {}
    return null;
  }

  public async addReviewComment(submissionId: string, comment: string, reviewerName?: string): Promise<boolean> {
    try {
      const res = await fetch('/api/submissions/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, comment, reviewerName }),
      });
      return res.ok;
    } catch (e) {}
    return false;
  }

  public async createChallenge(cData: any): Promise<FriendChallenge | null> {
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cData),
      });
      if (res.ok) {
        const json = await res.json();
        return json.challenge;
      }
    } catch (e) {}
    return null;
  }

  public async updateChallenge(id: string, updates: any): Promise<boolean> {
    try {
      const res = await fetch(`/api/challenges/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      return res.ok;
    } catch (e) {}
    return false;
  }

  public async inviteByEmail(toEmail: string, senderName: string, role?: string) {
    try {
      const res = await fetch('/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail, senderName, role }),
      });
      return await res.json();
    } catch (e) {
      return { success: false, error: 'Network error sending invitation' };
    }
  }

  public async markNotificationsRead(userId: string, notifId?: string) {
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, notifId }),
      });
    } catch (e) {}
  }

  public async resetServerState() {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      return res.ok;
    } catch (e) {}
    return false;
  }

  public async getNetworkIp() {
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) return null;
    try {
      const res = await fetch('/api/network-ip');
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) return await res.json();
    } catch (e) {}
    return null;
  }
}

export const realtime = new RealtimeService();
