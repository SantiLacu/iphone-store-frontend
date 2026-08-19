import authManager from './auth-manager.js';
import stateManager from '../services/state-store.js';

class AuthUI {
  constructor(container, router) {
    this.container = container;
    this.router = router;
  }

  render() {
    this.container.innerHTML = `
      <div class="container">
        <div class="card spacer-top-lg" style="max-width: 32rem; margin: 4rem auto;">
          <h2 class="modal-title">Tienda iPhone - Iniciar Sesión</h2>
          <form id="login-form">
            <div class="input-group">
              <label for="email">Email</label>
              <input type="email" id="email" name="email" placeholder="Ingrese su email" required />
            </div>
            <div class="input-group">
              <label for="password">Contraseña</label>
              <input type="password" id="password" name="password" placeholder="Ingrese su contraseña" required />
            </div>
            <div id="login-error" class="error-message" style="display: none;"></div>
            <button type="submit" class="btn btn-primary btn-full">
              Entrar
            </button>
          </form>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const form = this.container.querySelector('#login-form');
    const errorDiv = this.container.querySelector('#login-error');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const email = form.querySelector('#email').value.trim();
      const password = form.querySelector('#password').value;

      errorDiv.style.display = 'none';
      errorDiv.textContent = '';

      try {
        await authManager.login(email, password);
        this.router.navigate('/pos', { replace: true });
      } catch (error) {
        errorDiv.style.display = 'block';
        errorDiv.textContent = error.message || 'Error al iniciar sesión. Por favor, intente nuevamente.';
      }
    });
  }
}

export default AuthUI;
