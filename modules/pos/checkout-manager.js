import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';
import EventEmitter from '../services/events.js';

class CheckoutManager extends EventEmitter {
  constructor() {
    super();
    this.cart = [];
    this.tradeInPhone = null;
    this.paymentMethod = 'cash_ars';
    this._sales = [];
    this._syncFromState();

    stateManager.subscribe('currentCart', (value) => {
      this.cart = value || [];
      this.emit('cart_synced', this.cart);
    });

    stateManager.subscribe('sales', (sales) => {
      if (Array.isArray(sales)) {
        this._sales = sales;
      }
    });
  }

  _syncFromState() {
    const stored = stateManager.getState('currentCart');
    this.cart = Array.isArray(stored) ? [...stored] : [];

    const salesState = stateManager.getState('sales');
    this._sales = Array.isArray(salesState) ? [...salesState] : [];
  }

  _saveSalesToState() {
    stateManager.setState('sales', this._sales);
  }

  addToCart(product, quantity = 1) {
    this._syncFromState();

    const stock = Number(product.stock_quantity) || 0;
    const requestedQuantity = Number(quantity) || 0;
    if (stock <= 0 || requestedQuantity <= 0) {
      this.emit('cart_error', new Error('No hay stock disponible para este producto'));
      return this.cart;
    }

    const cart = this.cart;
    const existingIndex = cart.findIndex((item) => String(item.product_id) === String(product.id));

    if (existingIndex >= 0) {
      const nextQuantity = cart[existingIndex].quantity + requestedQuantity;
      if (nextQuantity > stock) {
        this.emit('cart_error', new Error('No hay suficiente stock disponible'));
        return this.cart;
      }
      cart[existingIndex].quantity = nextQuantity;
      cart[existingIndex].stock_quantity = stock;
    } else {
      cart.push({
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        unit_price: product.price,
        quantity: requestedQuantity,
        stock_quantity: stock,
        discount_amount: 0,
        cost: product.cost || 0,
      });
    }

    stateManager.setState('currentCart', cart);
    this.emit('cart_updated', cart);
    return cart;
  }

  updateQuantity(productId, quantity) {
    this._syncFromState();
    const cart = this.cart;
    const index = cart.findIndex((item) => String(item.product_id) === String(productId));
    if (index >= 0) {
      const stock = Number(cart[index].stock_quantity);
      const nextQuantity = Math.max(1, Number(quantity) || 1);
      cart[index].quantity = Number.isFinite(stock) && stock > 0
        ? Math.min(nextQuantity, stock)
        : nextQuantity;
      stateManager.setState('currentCart', cart);
      this.emit('cart_updated', cart);
    }
    return this.cart;
  }

  removeFromCart(productId) {
    this._syncFromState();
    this.cart = this.cart.filter((item) => String(item.product_id) !== String(productId));
    stateManager.setState('currentCart', this.cart);
    this.emit('cart_updated', this.cart);
    return this.cart;
  }

  getCart() {
    this._syncFromState();
    return this.cart;
  }

  calculateTotal() {
    this._syncFromState();
    let subtotal = 0;
    for (const item of this.cart) {
      const itemTotal = item.unit_price * item.quantity - (item.discount_amount || 0);
      subtotal += itemTotal;
    }

    if (this.tradeInPhone && this.tradeInPhone.discount_price) {
      subtotal -= parseFloat(this.tradeInPhone.discount_price);
    }

    return parseFloat(subtotal.toFixed(2));
  }

  setPaymentMethod(method) {
    this.paymentMethod = method;
    this.emit('payment_method_changed', method);
  }

  getPaymentMethod() {
    return this.paymentMethod;
  }

  applyPhoneDiscount(phoneData) {
    const {
      customer_name = null,
      customer_phone = null,
      customer_email = null,
      phone_model = null,
      phone_imei = null,
      phone_condition = null,
      discount_price = null,
    } = phoneData || {};

    this.tradeInPhone = {
      customer_name,
      customer_phone,
      customer_email,
      phone_model,
      phone_imei,
      phone_condition,
      discount_price,
    };

    const total = this.calculateTotal();
    this.emit('trade_in_applied', this.tradeInPhone, total);
    return total;
  }

  setTradeIn(tradeInData) {
    this.tradeInPhone = {
      phone_model: tradeInData.model,
      battery_health: tradeInData.battery_health,
      device_age_months: tradeInData.device_age_months,
      discount_price: tradeInData.discount_price,
      phone_condition: tradeInData.battery_health >= 80 ? 'good' : 'fair',
    };

    const total = this.calculateTotal();
    this.emit('trade_in_applied', this.tradeInPhone, total);
    return total;
  }

  getTradeIn() {
    return this.tradeInPhone;
  }

  clearTradeIn() {
    this.tradeInPhone = null;
    const total = this.calculateTotal();
    this.emit('trade_in_applied', null, total);
    return total;
  }

  getSales() {
    this._syncFromState();
    return this._sales;
  }

  _computeSaleMetrics(sale) {
    let totalCost = 0;
    const items = (sale.items || []).map((item) => {
      const cost = Number(item.cost_price || item.unit_cost || 0);
      const qty = Number(item.quantity || 0);
      totalCost += cost * qty;
      return {
        name: item.name || item.product_name || 'Producto',
        quantity: qty,
        unit_price: Number(item.unit_price || 0),
        unit_cost: cost,
        total: qty * Number(item.unit_price || 0),
      };
    });

    const revenue = Number(sale.total_amount || 0);
    const profit = revenue - totalCost;
    const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

    return {
      id: sale.id,
      sale_number: sale.sale_number,
      total_amount: revenue,
      payment_method: sale.payment_method,
      created_at: sale.created_at,
      cashier_id: sale.cashier_id,
      items,
      total_cost: totalCost,
      profit,
      profit_margin: parseFloat(profitMargin.toFixed(2)),
    };
  }

  async completeSale(tradeInData = null) {
    this._syncFromState();
    if (this.cart.length === 0) {
      throw new Error('El carrito está vacío');
    }

    const currentUser = stateManager.getState('currentUser');
    if (!currentUser || !currentUser.id) {
      throw new Error('No hay usuario autenticado');
    }

    let finalTradeIn = this.tradeInPhone;
    if (tradeInData) {
      finalTradeIn = {
        phone_model: tradeInData.model,
        battery_health: tradeInData.battery_health,
        device_age_months: tradeInData.device_age_months,
        discount_price: tradeInData.discount_price,
        phone_condition: tradeInData.battery_health >= 80 ? 'good' : 'fair',
      };
    }

    const salePayload = {
      cashier_id: currentUser.id,
      total_amount: this.calculateTotal(),
      payment_method: this.paymentMethod,
      exchange_phone: finalTradeIn
        ? `${finalTradeIn.phone_model}:${finalTradeIn.discount_price}`
        : null,
      items: this.cart.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount_amount: item.discount_amount || 0,
        cost: item.cost,
      })),
    };

    const previousCart = [...this.cart];
    const previousTradeIn = this.tradeInPhone;

    try {
      const response = await apiClient.post('/sales', salePayload);
      const sale = response.data;

      if (finalTradeIn && tradeInData) {
        await this.registerTradeInStock(tradeInData);
      }

      const enhancedSale = { ...sale, items: previousCart };
      this._sales = [enhancedSale, ...this._sales];
      this._saveSalesToState();

      this.cart = [];
      this.tradeInPhone = null;
      this.paymentMethod = 'cash_ars';
      stateManager.setState('currentCart', []);
      stateManager.setState('products_refresh', { ts: Date.now(), source: 'sale' });

      const enrichedSale = { ...enhancedSale, metrics: this._computeSaleMetrics(enhancedSale) };
      this.emit('sale_completed', { sale: enrichedSale, previousCart, tradeIn: previousTradeIn });
      this.emit('cart_updated', this.cart);
      return { sale: enrichedSale, previousCart };
    } catch (error) {
      this.emit('sale_error', error);
      throw error;
    }
  }

  clearCart() {
    this.cart = [];
    this.tradeInPhone = null;
    this.paymentMethod = 'cash_ars';
    stateManager.setState('currentCart', []);
    this.emit('cart_cleared');
    this.emit('cart_updated', this.cart);
    return this.cart;
  }

  clearLocalStorage() {
    localStorage.removeItem('iphone_store_currentCart');
    localStorage.removeItem('iphone_store_tradeInPhone');
  }

  registerTradeInStock(tradeInData) {
    return new Promise((resolve, reject) => {
      const stockEntry = {
        name: tradeInData.model,
        category: 'phone_used',
        price: tradeInData.discount_price || 0,
        cost: tradeInData.discount_price || 0,
        stock_quantity: 1,
        reorder_point: 0,
        sku: `TRADEIN-${Date.now()}`,
        description: `Trade-in: ${tradeInData.model}`,
        battery_percentage: tradeInData.battery_health,
        usage_time: `${tradeInData.device_age_months} meses`,
        is_trade_in: true,
        condition: 'usado',
        trade_customer_name: tradeInData.trade_customer_name,
        trade_customer_phone: tradeInData.trade_customer_phone,
      };
      apiClient.post('/products', stockEntry)
        .then((response) => {
          // También actualizar el stock del producto original si es necesario
          resolve(response);
        })
        .catch((err) => {
          // Si falla, intentar con nombre truncado si es muy largo
          console.error('Error registering trade-in stock:', err.message);
          reject(err);
        });
    });
  }
}

const checkoutManager = new CheckoutManager();

export default checkoutManager;
