import App from './app.js';
import Router from './router.js';
import stateManager from './services/state-store.js';
import authManager from './auth/auth-manager.js';

import '../styles/variables.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/layouts.css';
import '../styles/pos.css';

async function bootstrap() {
  await authManager.validateSession();

  const router = new Router();
  const app = new App({ router });
  window.app = app;
  window.router = router;

  router.add('/login', (params) => app.showLogin(params));
  router.add('/register', (params) => app.showRegister(params));
  router.add('/pos', (params) => app.showPOS(params), { requiresAuth: true });
  router.add('/stock', (params) => app.showStock(params), { requiresAuth: true });
  router.add('/reports', (params) => app.showReports(params), { requiresAuth: true });
  router.add('/dashboard', (params) => app.showDashboard(params), { requiresAuth: true });

  router.add('*', (params) => {
    if (!authManager.isAuthenticated()) {
      router.navigate('/login', { replace: true });
    }
  }, { fallback: true });

  const path = window.location.pathname;
  if (path === '/') {
    router.navigate(authManager.isAuthenticated() ? '/pos' : '/login', { replace: true });
  } else {
    router.handleRoute(path);
  }
}

bootstrap();