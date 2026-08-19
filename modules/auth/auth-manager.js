import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';
import EventEmitter from '../services/events.js';
import StorageManager from '../services/storage.js';

const storage = new StorageManager();
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'currentUser';
const EXPIRY_KEY = 'tokenExpiry';

const TOKEN_TTL = 24 * 60 * 60 * 1000;

function base64UrlDecode(str) {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  return decodeURIComponent(
    atob(base64)
      .split('')
      .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
}

function decodeJWT(token) {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(base64UrlDecode(payload));
  } catch {
    return null;
  }
}

class AuthManager extends EventEmitter {
  constructor() {
    super();
    this._restoreSession();
  }

  _restoreSession() {
    const token = storage.get(TOKEN_KEY);
    const user = storage.get(USER_KEY);
    if (token && user) {
      stateManager.setState(USER_KEY, user);
      this.emit('restored', user);
    }
  }

  async login(email, password) {
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      const { token, user } = response.data;

      storage.set(TOKEN_KEY, token, TOKEN_TTL);
      storage.set(USER_KEY, user, TOKEN_TTL);
      storage.set(EXPIRY_KEY, Date.now() + TOKEN_TTL, TOKEN_TTL);
      stateManager.setState(USER_KEY, user);
      this.emit('login', user);
      return { success: true, user, token };
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async register(email, password, role) {
    try {
      const response = await apiClient.post('/auth/register', { email, password, role });
      const { user } = response.data;
      this.emit('registered', user);
      return { success: true, user };
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async validateSession() {
    const token = storage.get(TOKEN_KEY);
    const user = storage.get(USER_KEY);
    const expiry = storage.get(EXPIRY_KEY);

    if (!token) {
      return { valid: false, user: null };
    }

    if (expiry && Date.now() > expiry) {
      this.logout();
      return { valid: false, user: null };
    }

    const payload = decodeJWT(token);
    if (!payload) {
      this.logout();
      return { valid: false, user: null };
    }

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      this.logout();
      return { valid: false, user: null };
    }

    const mergedUser = user || { email: payload.email, role: payload.role, id: payload.userId };
    stateManager.setState(USER_KEY, mergedUser);
    this.emit('restored', mergedUser);
    return { valid: true, user: mergedUser, token };
  }

  logout() {
    storage.remove(TOKEN_KEY);
    storage.remove(USER_KEY);
    storage.remove(EXPIRY_KEY);
    stateManager.setState(USER_KEY, null);
    this.emit('logout');
  }

  isAuthenticated() {
    const token = storage.get(TOKEN_KEY);
    const expiry = storage.get(EXPIRY_KEY);
    if (!token) return false;
    if (expiry && Date.now() > expiry) {
      this.logout();
      return false;
    }
    return true;
  }

  isManager() {
    const user = stateManager.getState(USER_KEY) || storage.get(USER_KEY);
    return user && user.role === 'manager';
  }

  getCurrentUser() {
    return stateManager.getState(USER_KEY) || storage.get(USER_KEY);
  }

  getToken() {
    return storage.get(TOKEN_KEY);
  }
}

const authManager = new AuthManager();

export default authManager;
