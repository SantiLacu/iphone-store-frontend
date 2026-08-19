/**
 * Receipt Modal Component
 * Shows a confirmation receipt after a sale is completed
 * Connects to backend /api/sales/:id to fetch sale details
 */
import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';
import EventEmitter from '../services/events.js';

const EXCHANGE_RATE_USD_ARS = 850;

class ReceiptModal extends EventEmitter {
  constructor() {
    super();
    this.modal = null;
    this._boundHandleKey = this._handleKeydown.bind(this);
  }

  async show(saleId, paymentData = null) {
    this.saleId = saleId;
    let saleData = null;

    if (saleId) {
      try {
        const response = await apiClient.get(`/sales/${saleId}`);
        saleData = response.data;
      } catch (error) {
        console.error('Error fetching sale details:', error);
      }
    }

    const cart = stateManager.getState('currentCart') || [];
    const total = paymentData?.total ?? 0;
    const paymentMethod = paymentData?.method || 'cash_ars';

    if (!saleData) {
      saleData = {
        sale_number: 'N/A',
        total_amount: total,
        payment_method: paymentMethod,
        created_at: new Date().toISOString(),
        items: cart
      };
    }

    this._renderModal(saleData, paymentData);
  }

  _renderModal(sale, paymentData = null) {
    const items = sale.items || [];
    const totalAmount = sale.total_amount || 0;
    const paymentMethod = sale.payment_method || 'cash';
    const saleNumber = sale.sale_number || 'N/A';
    const saleDate = sale.created_at
      ? new Date(sale.created_at).toLocaleString('es-AR')
      : new Date().toLocaleString('es-AR');

    this.lastSaleNumber = saleNumber;
    this.lastTotal = Number(totalAmount);

    let itemsHtml = '';
    items.forEach((item) => {
      const itemPrice = Number(item.unit_price || 0);
      const itemQty = Number(item.quantity || 1);
      itemsHtml += `
        <div class="receipt-item">
          <div class="receipt-item-name">${item.name || item.product_name || 'Producto'}</div>
          <div class="receipt-item-qty">${itemQty} x $${itemPrice.toFixed(2)}</div>
          <div class="receipt-item-total">$${(itemQty * itemPrice).toFixed(2)}</div>
        </div>
      `;
    });

    if (items.length === 0) {
      itemsHtml = '<div class="text-muted">No hay productos en la venta</div>';
    }

    const modal = document.createElement('div');
    modal.className = 'receipt-modal-overlay active';
    modal.innerHTML = `
      <div class="receipt-modal centered">
        <div class="receipt-header">
          <h3>✅ ¡Venta Exitosa!</h3>
          <button class="receipt-close" data-action="close">×</button>
        </div>
        <div class="receipt-body">
          <div class="receipt-details">
            <div class="receipt-row">
              <span class="receipt-label">Venta N°:</span>
              <span class="receipt-value">${saleNumber}</span>
            </div>
            <div class="receipt-row">
              <span class="receipt-label">Fecha:</span>
              <span class="receipt-value">${saleDate}</span>
            </div>
            <div class="receipt-row">
              <span class="receipt-label">Método:</span>
              <span class="receipt-value">${this._formatPaymentMethod(paymentMethod)}</span>
            </div>
            ${paymentData && paymentData.currency === 'usd' ? `
              <div class="receipt-row">
                <span class="receipt-label">Cotización:</span>
                <span class="receipt-value">$${Number(paymentData.exchangeRate).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Cobrado en USD:</span>
                <span class="receipt-value">US$ ${Number(paymentData.usdAmount).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            ` : ''}
            ${paymentData && paymentData.tradeIn ? `
              <div class="receipt-row">
                <span class="receipt-label">Trade-in:</span>
                <span class="receipt-value">${paymentData.tradeIn.model}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Descuento trade-in:</span>
                <span class="receipt-value">-$${Number(paymentData.tradeIn.discount_price).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            ` : ''}
          </div>

          <div class="receipt-divider"></div>

          <ul class="receipt-items">
            ${itemsHtml}
          </ul>

          <div class="receipt-divider"></div>

          <div class="receipt-total">
            <span>Total:</span>
            <span>$${Number(totalAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
        <div class="receipt-footer">
          <button class="btn btn-secondary" data-action="close">Cerrar</button>
          <button class="btn btn-primary" data-action="whatsapp">Compartir por WhatsApp</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    this.modal = modal;
    window.receiptModal = this;
    document.addEventListener('keydown', this._boundHandleKey);

    this._bindEvents(modal);
  }

  _formatPaymentMethod(method) {
    const methods = {
      cash: 'Efectivo',
      cash_ars: 'Efectivo ARS',
      cash_usd: 'Efectivo USD',
      mercadopago: 'MercadoPago',
      trade_in: 'Trade-In',
      card: 'Tarjeta',
      transfer: 'Transferencia',
    };
    return methods[method] || method || 'Efectivo';
  }

  _bindEvents(modal) {
    modal.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this._hide();
        } else if (action === 'whatsapp') {
          this._shareWhatsApp();
        }
      });
    });
  }

  _shareWhatsApp() {
    const saleNumber = this.lastSaleNumber || 'N/A';
    const total = this.lastTotal || 0;
    const message = encodeURIComponent(`¡Venta completada! 🧾\n\nVenta N°: ${saleNumber}\nTotal: $${total.toFixed(2)}\n\nGracias por su compra!`);
    const whatsappUrl = `https://wa.me/?text=${message}`;
    window.open(whatsappUrl, '_blank');
  }

  _handleKeydown(e) {
    if (e.key === 'Escape') {
      this._hide();
    }
  }

  _hide() {
    if (this.modal) {
      this.modal.remove();
      this.modal = null;
    }
    document.removeEventListener('keydown', this._boundHandleKey);
    window.receiptModal = null;
    this.emit('closed');
  }
}

const receiptModal = new ReceiptModal();
export default receiptModal;
