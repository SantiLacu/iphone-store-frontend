import accessoryManager from './accessory-manager.js';
import stateManager from './services/state-store.js';

class AccessoryUI {
  constructor(container, router) {
    this.container = container;
    this.router = router;
    this.editingAccessory = null;
    this.activeSubtype = 'all';
  }

  async render() {
    let accessories;
    if (this.activeSubtype === 'all') {
      accessories = await accessoryManager.getAccessories();
    } else {
      accessories = await accessoryManager.getBySubtype(this.activeSubtype);
    }

    this.container.innerHTML = `
      <div class="container">
        <div class="header">
          <div class="nav">
            <div class="nav-item ${this.activeSubtype === 'all' ? 'active' : ''}" data-filter="all">Todos</div>
            <div class="nav-item ${this.activeSubtype === 'cases' ? 'active' : ''}" data-filter="cases">Fundas</div>
            <div class="nav-item ${this.activeSubtype === 'keys' ? 'active' : ''}" data-filter="keys">Llaves</div>
            <div class="nav-item ${this.activeSubtype === 'headphones' ? 'active' : ''}" data-filter="headphones">Auriculares</div>
          </div>
          <button id="add-accessory-btn" class="btn btn-primary">Agregar Accesorio</button>
        </div>

        ${this._renderAccessoryGrid(accessories)}
      </div>

      <div id="form-modal" class="form-modal inactive">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title" id="form-title">Agregar Accesorio</h3>
            <button class="modal-close" id="close-modal">&times;</button>
          </div>
          <form id="accessory-form">
            <div class="input-group">
              <label for="name">Nombre</label>
              <input type="text" id="name" name="name" required />
            </div>
            <div class="input-group">
              <label for="subtype">Subtipo</label>
              <select id="subtype" name="subtype" required>
                <option value="cases">Fundas</option>
                <option value="keys">Llaves</option>
                <option value="headphones">Auriculares</option>
              </select>
            </div>
            <div class="input-group">
              <label for="sku">SKU</label>
              <input type="text" id="sku" name="sku" required />
            </div>
            <div class="input-group">
              <label for="price">Precio</label>
              <input type="number" id="price" name="price" step="0.01" required />
            </div>
            <div class="input-group">
              <label for="stock_quantity">Cantidad en Stock</label>
              <input type="number" id="stock_quantity" name="stock_quantity" required />
            </div>
            <div class="input-group">
              <label for="reorder_point">Punto de Reorden</label>
              <input type="number" id="reorder_point" name="reorder_point" value="1" />
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="cancel-btn">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar</button>
            </div>
          </form>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderAccessoryGrid(accessories) {
    if (!accessories || accessories.length === 0) {
      return `<div class="card spacer-top-sm"><p>No se encontraron accesorios.</p></div>`;
    }

    return `
      <div class="grid grid-cols-4 spacer-top-sm">
        ${accessories.map((accessory) => `
          <div class="card" data-id="${accessory.id}">
            <h3>${accessory.name}</h3>
            <p>SKU: ${accessory.sku}</p>
            <p>Precio: $${accessory.price}</p>
            <p>Stock: ${accessory.stock_quantity}</p>
            <p>Tipo: ${accessory.subtype || accessory.category}</p>
            <div class="spacer-top-sm" style="display: flex; gap: var(--space-2);">
              <button class="btn btn-secondary btn-sm" data-action="edit">Editar</button>
              <button class="btn btn-secondary btn-sm" data-action="stock">Stock</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  _bindEvents() {
    const accessoryForm = this.container.querySelector('#accessory-form');
    const closeModalBtn = this.container.querySelector('#close-modal');
    const cancelBtn = this.container.querySelector('#cancel-btn');
    const navItems = this.container.querySelectorAll('.nav-item[data-filter]');

    navItems.forEach((item) => {
      item.addEventListener('click', () => {
        this.activeSubtype = item.dataset.filter;
        this.render();
      });
    });

    this.container.querySelector('#add-accessory-btn').addEventListener('click', () => {
      this.editingAccessory = null;
      this._openForm('Agregar Accesorio', {}, 'cases');
    });

    closeModalBtn.addEventListener('click', () => this._closeForm());
    cancelBtn.addEventListener('click', () => this._closeForm());

    this.container.addEventListener('click', (event) => {
      const card = event.target.closest('[data-action]');
      if (!card) return;

      const action = card.dataset.action;
      const accessoryCard = card.closest('[data-id]');
      const accessoryId = accessoryCard ? accessoryCard.dataset.id : null;

      if (action === 'edit' && accessoryId) {
        this._editAccessory(accessoryId);
      } else if (action === 'stock' && accessoryId) {
        this._adjustStock(accessoryId);
      }
    });

    accessoryForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const formData = new FormData(accessoryForm);
      const data = Object.fromEntries(formData.entries());

      try {
        if (this.editingAccessory) {
          await accessoryManager.updateAccessory(this.editingAccessory.id, data);
        } else {
          await accessoryManager.addAccessory(data);
        }
        this._closeForm();
        this.render();
      } catch (error) {
        console.error('Error al guardar accesorio:', error);
      }
    });
  }

  _openForm(title, accessory, defaultSubtype = 'cases') {
    this.editingAccessory = accessory;
    const formModal = this.container.querySelector('#form-modal');
    const formTitle = this.container.querySelector('#form-title');
    const form = this.container.querySelector('#accessory-form');

    if (formTitle) formTitle.textContent = title;
    if (accessory && accessory.id) {
      form.name.value = accessory.name || '';
      form.subtype.value = accessory.subtype || defaultSubtype;
      form.sku.value = accessory.sku || '';
      form.price.value = accessory.price || '';
      form.stock_quantity.value = accessory.stock_quantity || '';
      form.reorder_point.value = accessory.reorder_point || 1;
    } else {
      form.reset();
      form.subtype.value = defaultSubtype;
    }

    if (formModal) formModal.className = 'form-modal active';
  }

  _closeForm() {
    const formModal = this.container.querySelector('#form-modal');
    if (formModal) formModal.className = 'form-modal inactive';
    this.editingAccessory = null;
  }

  async _editAccessory(id) {
    try {
      const accessory = await accessoryManager.getAccessoryById(id);
      this._openForm('Editar Accesorio', accessory, accessory.subtype || 'cases');
    } catch (error) {
      console.error('Error al cargar accesorio:', error);
    }
  }

  async _adjustStock(id) {
    const quantity = prompt('Ingrese el ajuste de stock (use - para decremento):');
    if (quantity === null) return;

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty === 0) return;

    try {
      await accessoryManager.updateStock(id, qty);
      this.render();
    } catch (error) {
      console.error('Error al actualizar stock:', error);
    }
  }
}

export default AccessoryUI;
