class EventEmitter {
  constructor() {
    this._events = new Map();
  }

  on(eventName, callback) {
    if (!this._events.has(eventName)) {
      this._events.set(eventName, []);
    }
    this._events.get(eventName).push(callback);

    return () => {
      const handlers = this._events.get(eventName);
      if (handlers) {
        this._events.set(eventName, handlers.filter(h => h !== callback));
      }
    };
  }

  emit(eventName, state) {
    const handlers = this._events.get(eventName);
    if (handlers && handlers.length > 0) {
      handlers.forEach(callback => {
        try {
          callback(state);
        } catch (error) {
          console.error(`Error in event handler for '${eventName}':`, error);
        }
      });
    }
  }

  once(eventName, callback) {
    const unsub = this.on(eventName, (...args) => {
      unsub();
      callback(...args);
    });
  }
}

class StateStore {
  constructor(initialState = {}) {
    this._emitter = new EventEmitter();
    this._keyEmitters = new Map();
    this._state = { ...initialState };
  }

  /** Get entire state object */
  getState() {
    return this._state;
  }

  /**
   * Get a specific state key (alias: get)
   * @param {string} key
   */
  get(key) {
    return this._state[key];
  }

  getState(key) {
    if (key === undefined) return this._state;
    return this._state[key];
  }

  /**
   * Set a specific state key with change detection
   * Supports both:
   *   setState('sales', []) - key/value pair
   *   setState({ sales: [] }) - object merge
   */
  setState(keyOrObj, value) {
    if (typeof keyOrObj === 'string') {
      const key = keyOrObj;
      const oldVal = this._state[key];
      const newVal = value !== undefined ? value : oldVal;

      this._state = { ...this._state, [key]: newVal };

      this._emitter.emit('state:updated', this._state);
      if (newVal !== oldVal) {
        this._emitter.emit(`state:${key}`, newVal);
        const ke = this._keyEmitters.get(key);
        if (ke) {
          ke.emit('change', newVal);
        }
      }
      return;
    }

    if (typeof keyOrObj === 'object' && keyOrObj !== null) {
      const newState = { ...this._state, ...keyOrObj };
      this._state = newState;
      this._emitter.emit('state:updated', this._state);

      for (const key of Object.keys(keyOrObj)) {
        this._emitter.emit(`state:${key}`, this._state[key]);
        const ke = this._keyEmitters.get(key);
        if (ke) {
          ke.emit('change', this._state[key]);
        }
      }
    }
  }

  /**
   * Set a specific state key (alias)
   */
  set(key, value) {
    this.setState(key, value);
  }

  /**
   * Subscribe to changes on a specific key
   * @param {string} key
   * @param {Function} callback
   * @returns {Function} unsubscribe
   */
  subscribe(key, callback) {
    if (!this._keyEmitters.has(key)) {
      this._keyEmitters.set(key, new EventEmitter());
    }
    const ke = this._keyEmitters.get(key);
    return ke.on('change', callback);
  }

  /**
   * Subscribe to emitter events ('state:updated', 'state:cart', etc.)
   */
  on(eventName, callback) {
    return this._emitter.on(eventName, callback);
  }

  emit(eventName, state) {
    this._emitter.emit(eventName, state);
  }
}

export { EventEmitter };

export const store = new StateStore({
  cart: { items: [], total: 0 },
  stock: { items: [], lastUpdated: null },
  sale: { completed: false, total: 0 },
  sales: [],
  products: [],
  currentCart: [],
  currentUser: null,
  dashboard: null,
  state: { updatedAt: new Date().toISOString() },
});

export default store;