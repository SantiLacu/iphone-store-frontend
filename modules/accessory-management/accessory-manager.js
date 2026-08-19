import apiClient from '../services/api-client.js';
import EventEmitter from '../services/events.js';
import stateManager from '../services/state-store.js';

const ACCESSORY_SUBTYPES = ['cases', 'keys', 'headphones'];

class AccessoryManager extends EventEmitter {
  async getAccessories() {
    try {
      const response = await apiClient.get('/products?category=accessory');
      return response.data || [];
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async getBySubtype(subtype) {
    try {
      const response = await apiClient.get(`/products?category=accessory&subtype=${subtype}`);
      return response.data || [];
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async addAccessory(accessoryData) {
    try {
      const payload = {
        ...accessoryData,
        category: 'accessory',
      };
      const response = await apiClient.post('/products', payload);
      const accessory = response.data;
      this.emit('accessory_added', accessory);
      return accessory;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async addCase(caseData) {
    return this.addAccessory({ ...caseData, subtype: 'cases' });
  }

  async addKey(keyData) {
    return this.addAccessory({ ...keyData, subtype: 'keys' });
  }

  async addHeadphone(headphoneData) {
    return this.addAccessory({ ...headphoneData, subtype: 'headphones' });
  }

  async updateAccessory(id, accessoryData) {
    try {
      const response = await apiClient.put(`/products/${id}`, accessoryData);
      const accessory = response.data;
      this.emit('accessory_updated', accessory);
      return accessory;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async getAccessoryById(id) {
    try {
      const response = await apiClient.get(`/products/${id}`);
      return response.data;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async updateStock(id, quantity) {
    try {
      const response = await apiClient.post('/inventory/movement', {
        product_id: id,
        quantity,
        type: 'ADJUSTMENT',
      });
      this.emit('stock_updated', response);
      return response;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  getSubtypes() {
    return ACCESSORY_SUBTYPES;
  }
}

const accessoryManager = new AccessoryManager();

export default accessoryManager;
