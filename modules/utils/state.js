import EventEmitter from './events.js';
import StorageManager from './storage.js';

const PERSISTED_KEYS = ['currentUser', 'currentCart', 'inventory'];
const storage = new StorageManager();

class StateManager extends EventEmitter {
  constructor() {
    super();
    this.state = {};
    this._init();
  }

  _init() {
    PERSISTED_KEYS.forEach((key) => {
      const saved = storage.get(key);
      if (saved !== null) {
        this.state[key] = saved;
      }
    });
  }

  setState(key, value) {
    const previous = this.state[key];
    this.state[key] = value;

    if (PERSISTED_KEYS.includes(key)) {
      storage.set(key, value);
    }

    this.emit(key, value, previous);
    this.emit('change', key, value, previous);
  }

  getState(key) {
    return this.state[key];
  }

  getAll() {
    return { ...this.state };
  }

  subscribe(key, callback) {
    if (typeof key === 'function') {
      callback = key;
      key = 'change';
    }
    return this.on(key, callback);
  }

  unsubscribe(key, callback) {
    if (typeof key === 'function') {
      callback = key;
      key = 'change';
    }
    return this.off(key, callback);
  }

  clear(key) {
    if (key) {
      delete this.state[key];
      if (PERSISTED_KEYS.includes(key)) {
        storage.remove(key);
      }
      this.emit(key, undefined, undefined);
      this.emit('change', key, undefined, undefined);
    } else {
      this.state = {};
      storage.clear();
      this.emit('change', null, null, null);
    }
  }
}

const stateManager = new StateManager();

export default stateManager;