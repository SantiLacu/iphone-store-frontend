import checkoutManager from './checkout-manager.js';
import tradeInModal from './trade-in-modal.js';

class PaymentModal {
  constructor() {
    this.onComplete = null;
    this.onCancel = null;
    this._boundHandleKey = this._handleKeydown.bind(this);
  }

  show(total) {
    this.total = total;
    this.tradeInApplied = null;
    this._renderModal();
  }

  _renderModal() {
    const total = this.total;
    const modal = document.createElement('div');
    modal.className = 'payment-modal-overlay active';
    modal.innerHTML = `
      <div class="payment-modal centered">
        <div class="payment-header">
          <h3>Método de Pago</h3>
          <span class="payment-total">$${total.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          <button class="payment-close" data-action="close">×</button>
        </div>
        <div class="payment-body">
          ${this.tradeInApplied ? `
            <div class="trade-in-applied-note">
              📱 Trade-in aplicado: <strong>${this.tradeInApplied.model}</strong>
              — descuento $${Number(this.tradeInApplied.discount_price).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          ` : ''}

          <div class="payment-option selected" data-method="cash">
            <label class="payment-radio">
              <input type="radio" name="payment" value="cash" checked> Efectivo
            </label>
            <div class="cash-details">
              <div class="form-group currency-choice">
                <label>Moneda</label>
                <div class="radio-group">
                  <label><input type="radio" name="currency" value="ars" checked> Pesos (ARS)</label>
                  <label><input type="radio" name="currency" value="usd"> Dólares (USD)</label>
                </div>
              </div>
              <div id="cash-usd-fields" class="form-group" style="display: none;">
                <label>Cotización del dólar (ARS por USD)</label>
                <input type="number" id="exchange-rate" class="input-field" min="0.01" step="0.01" placeholder="Ej: 1200" />
                <div class="exchange-rate" id="usd-equivalent"></div>
              </div>
            </div>
          </div>

          <div class="payment-option" data-method="mercadopago">
            <label class="payment-radio">
              <input type="radio" name="payment" value="mercadopago"> Mercado Pago
            </label>
            <div class="cash-details">
              <p class="mp-note">Se cobra el monto exacto: <strong>$${total.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></p>
            </div>
          </div>

          ${!this.tradeInApplied ? `
            <div class="payment-option" data-method="trade_in">
              <label class="payment-radio">
                <input type="radio" name="payment" value="trade_in"> Trade-In (celular usado)
              </label>
              <div class="cash-details">
                <p class="mp-note">Se abre un formulario para cargar el equipo usado; su costo se resta del total y volvés acá para completar el pago del resto.</p>
              </div>
            </div>
          ` : ''}
        </div>
        <div class="payment-footer">
          <button class="btn btn-secondary" data-action="close">Cancelar</button>
          <button class="btn btn-primary" data-action="confirm">Confirmar Venta</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    this.modal = modal;
    window.paymentModal = this;
    document.addEventListener('keydown', this._boundHandleKey);

    const radios = modal.querySelectorAll('input[name="payment"]');
    radios.forEach(radio => {
      radio.addEventListener('change', (e) => {
        const method = e.target.value;
        modal.querySelectorAll('.payment-option').forEach(opt => {
          opt.classList.toggle('selected', opt.dataset.method === method);
        });
        this._updateConfirmState();
      });
    });

    const currencyRadios = modal.querySelectorAll('input[name="currency"]');
    currencyRadios.forEach(radio => {
      radio.addEventListener('change', (e) => {
        const usdFields = modal.querySelector('#cash-usd-fields');
        usdFields.style.display = e.target.value === 'usd' ? 'block' : 'none';
        this._updateUsdEquivalent();
        this._updateConfirmState();
      });
    });

    const exchangeRateInput = modal.querySelector('#exchange-rate');
    if (exchangeRateInput) {
      exchangeRateInput.addEventListener('input', () => {
        this._updateUsdEquivalent();
        this._updateConfirmState();
      });
    }

    modal.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this._hide();
          if (this.onCancel) this.onCancel();
        } else if (action === 'confirm') {
          this._confirm();
        }
      });
    });

    this._updateConfirmState();
  }

  _updateUsdEquivalent() {
    const modal = this.modal;
    if (!modal) return;
    const equivalentEl = modal.querySelector('#usd-equivalent');
    if (!equivalentEl) return;
    const rate = parseFloat(modal.querySelector('#exchange-rate')?.value);
    if (rate > 0) {
      const usdAmount = this.total / rate;
      equivalentEl.textContent = `Cobrar: US$ ${usdAmount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else {
      equivalentEl.textContent = '';
    }
  }

  _updateConfirmState() {
    const modal = this.modal;
    if (!modal) return;
    const confirmBtn = modal.querySelector('[data-action="confirm"]');
    const selectedMethod = modal.querySelector('input[name="payment"]:checked')?.value;

    let valid = true;
    if (selectedMethod === 'cash') {
      const currency = modal.querySelector('input[name="currency"]:checked')?.value;
      if (currency === 'usd') {
        const rate = parseFloat(modal.querySelector('#exchange-rate')?.value);
        valid = rate > 0;
      }
    }

    confirmBtn.disabled = !valid;
    confirmBtn.classList.toggle('btn-disabled', !valid);
  }

  _confirm() {
    const modal = this.modal;
    if (!modal) return;

    const selectedMethod = modal.querySelector('input[name="payment"]:checked')?.value;

    if (selectedMethod === 'trade_in') {
      this._openTradeIn();
      return;
    }

    let paymentMethod = 'mercadopago';
    const paymentData = { total: this.total };
    if (this.tradeInApplied) {
      paymentData.tradeIn = this.tradeInApplied;
    }

    if (selectedMethod === 'cash') {
      const currency = modal.querySelector('input[name="currency"]:checked')?.value;
      if (currency === 'usd') {
        const exchangeRate = parseFloat(modal.querySelector('#exchange-rate')?.value || 0);
        if (!(exchangeRate > 0)) return;
        paymentMethod = 'cash_usd';
        paymentData.currency = 'usd';
        paymentData.exchangeRate = exchangeRate;
        paymentData.usdAmount = this.total / exchangeRate;
      } else {
        paymentMethod = 'cash_ars';
        paymentData.currency = 'ars';
      }
    } else {
      paymentMethod = 'mercadopago';
      paymentData.currency = 'ars';
    }

    paymentData.method = paymentMethod;
    checkoutManager.setPaymentMethod(paymentMethod);

    this._hide();
    if (this.onComplete) {
      this.onComplete(paymentData);
    }
  }

  _openTradeIn() {
    this._hide();
    tradeInModal.show(this.total);

    tradeInModal.onComplete = async (tradeInData) => {
      try {
        await checkoutManager.registerTradeInStock(tradeInData);
        checkoutManager.setTradeIn(tradeInData);

        const newRemaining = Math.max(0, checkoutManager.calculateTotal());
        this.total = newRemaining;
        this.tradeInApplied = tradeInData;
        this._renderModal();
      } catch (error) {
        alert('Error al registrar el trade-in en stock: ' + error.message);
        this._renderModal();
      }
    };

    tradeInModal.onCancel = () => {
      this._renderModal();
    };
  }

  _handleKeydown(e) {
    if (e.key === 'Escape') {
      this._hide();
      if (this.onCancel) this.onCancel();
    }
  }

  _hide() {
    if (this.modal) {
      this.modal.remove();
      this.modal = null;
    }
    document.removeEventListener('keydown', this._boundHandleKey);
    window.paymentModal = null;
  }
}

const paymentModal = new PaymentModal();
export default paymentModal;
