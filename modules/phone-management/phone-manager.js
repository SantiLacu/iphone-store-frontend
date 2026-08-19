import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';
import EventEmitter from '../services/events.js';

class PhoneManager extends EventEmitter {
  async getPhones() {
    try {
      const response = await apiClient.get('/products?category=phone_new');
      return response.data || [];
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async getUsedPhones() {
    try {
      const response = await apiClient.get('/products?category=phone_used');
      return response.data || [];
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async addPhone(phoneData) {
    try {
      const payload = {
        ...phoneData,
        category: 'phone_new',
      };
      const response = await apiClient.post('/products', payload);
      const phone = response.data;
      this.emit('phone_added', phone);
      return phone;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async addUsedPhone(phoneData) {
    try {
      const payload = {
        ...phoneData,
        category: 'phone_used',
      };
      const response = await apiClient.post('/products', payload);
      const phone = response.data;
      this.emit('phone_added', phone);
      return phone;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async updatePhone(id, phoneData) {
    try {
      const response = await apiClient.put(`/products/${id}`, phoneData);
      const phone = response.data;
      this.emit('phone_updated', phone);
      return phone;
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  async getPhoneById(id) {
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
}

const phoneManager = new PhoneManager();

export default phoneManager;
