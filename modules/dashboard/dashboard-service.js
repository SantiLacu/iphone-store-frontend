import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';
import EventEmitter from '../services/events.js';

const SSE_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

class DashboardService extends EventEmitter {
  constructor() {
    super();
    this.eventSource = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.subscribers = new Set();
  }

  async fetchTodaySummary() {
    try {
      const response = await apiClient.get('/dashboard/today');
      const data = response.data;
      this._notify(data);
      this.emit('today_summary', data);
      return data;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  connect() {
    if (this.eventSource) {
      this.eventSource.close();
    }

    const token = localStorage.getItem('iphone_store_authToken');
    const url = `${SSE_BASE_URL}/api/dashboard/updates?token=${token}`;

    this.eventSource = new EventSource(url);

    this.eventSource.onopen = () => {
      this.reconnectAttempts = 0;
      this.emit('connected');
    };

    this.eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.emit('sse_message', data);
      this._notify(data);
    };

    this.eventSource.onerror = (error) => {
      this.emit('sse_error', error);

      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => {
          this.connect();
        }, this.reconnectDelay * this.reconnectAttempts);
      }
    };
  }

  disconnect() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  subscribe(callback) {
    if (typeof callback === 'function') {
      this.subscribers.add(callback);
    }
    return () => {
      this.subscribers.delete(callback);
    };
  }

  _notify(data) {
    this.subscribers.forEach((callback) => {
      try {
        callback(data);
      } catch (err) {
        console.error('Dashboard subscriber error:', err);
      }
    });
  }

  async start() {
    await this.fetchTodaySummary();
    this.connect();
  }

  stop() {
    this.disconnect();
    this.subscribers.clear();
  }
}

const dashboardService = new DashboardService();

export default dashboardService;