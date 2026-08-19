import StorageManager from './storage.js';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const storage = new StorageManager();

class ApiClient {
  constructor(baseURL = BASE_URL) {
    this.baseURL = baseURL;
  }

  getHeaders() {
    const token = storage.get('auth_token');
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: this.getHeaders(),
      ...options,
    };
    delete config.responseType;

    let response;
    try {
      response = await fetch(url, config);
    } catch (error) {
      throw new Error(`Error de red: ${error.message}`);
    }

    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        try { data = await response.json(); } catch {}
      }
      const message = data?.message || `HTTP ${response.status}: ${response.statusText}`;
      throw new Error(message);
    }

    const responseType = options.responseType || 'json';
    if (responseType === 'blob') {
      return await response.blob();
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }

    return await response.text();
  }

  async get(endpoint, options = {}) {
    return this.request(endpoint, { method: 'GET', ...options });
  }

  async post(endpoint, body, options = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      ...options,
    });
  }

  async put(endpoint, body, options = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      ...options,
    });
  }

  async delete(endpoint, options = {}) {
    return this.request(endpoint, { method: 'DELETE', ...options });
  }
}

const apiClient = new ApiClient();

export default apiClient;