import { EventEmitter } from '../services/state-store';

export class MetricsSSE extends EventEmitter {
  constructor() {
    super();
    this.listeners = [];
    this.initializeSSE();
  }

  initializeSSE() {
    // Connect to the dashboard SSE endpoint
    this.connectSSE();
  }

  connectSSE() {
    // Server-Sent Events connection to /dashboard/today
    const source = new EventSource('/api/dashboard/today');

    source.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.emit('metricUpdated', data);
    };

    source.onerror = (error) => {
      console.error('SSE error:', error);
      this.emit('connectionError', error);
      // Attempt reconnection
      setTimeout(() => this.connectSSE(), 3000);
    };

    this.listeners.push(() => {
      source.close();
    });
  }

  disconnect() {
    this.listeners.forEach(unsubscribe => unsubscribe());
    this.listeners = [];
  }
}