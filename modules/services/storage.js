export const STORAGE_PREFIX = 'iphone_store_';

class StorageManager {
  constructor(prefix = STORAGE_PREFIX) {
    this.prefix = prefix;
  }

  _getKey(key) {
    return `${this.prefix}${key}`;
  }

  set(key, value, ttl = null) {
    const fullKey = this._getKey(key);
    let item = {
      value: value,
    };

    if (ttl) {
      const expiresAt = Date.now() + ttl;
      item = {
        value: value,
        expiresAt: expiresAt,
      };
    }

    try {
      localStorage.setItem(fullKey, JSON.stringify(item));
    } catch (error) {
      console.error('Failed to set storage item:', error);
    }
    return value;
  }

  get(key, defaultValue = null) {
    const fullKey = this._getKey(key);
    try {
      const item = localStorage.getItem(fullKey);
      if (item === null) {
        return defaultValue;
      }

      const parsed = JSON.parse(item);

      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        localStorage.removeItem(fullKey);
        return defaultValue;
      }

      return parsed.value;
    } catch (error) {
      console.error('Failed to get storage item:', error);
      return defaultValue;
    }
  }

  remove(key) {
    const fullKey = this._getKey(key);
    try {
      localStorage.removeItem(fullKey);
    } catch (error) {
      console.error('Failed to remove storage item:', error);
    }
  }

  clear() {
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith(this.prefix)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Failed to clear storage items:', error);
    }
  }

  has(key) {
    return this.get(key, undefined) !== undefined;
  }
}

export default StorageManager;