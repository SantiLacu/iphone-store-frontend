import stateManager from './services/state-store.js';

class Router {
  constructor() {
    this.routes = [];
    this._bindPopState();
  }

  _bindPopState() {
    window.addEventListener('popstate', (event) => {
      this._handlePopState(event);
    });
  }

  add(path, callback, options = {}) {
    const pattern = this._compilePath(path);
    this.routes.push({
      path,
      pattern,
      callback,
      options,
    });
  }

  _compilePath(path) {
    const paramNames = [];
    let pattern = path
      .replace(/[\.+*?^${}()|[\]\\]/g, '\\$&')
      .replace(/:(.+?)(\/|$)/g, (match, param, next) => {
        paramNames.push(param);
        return `([^/]+)${next}`;
      })
      .replace(/:(.+?)$/g, (match, param) => {
        paramNames.push(param);
        return `([^/]+)`;
      });

    if (!pattern.startsWith('^')) {
      pattern = `^${pattern}`;
    }
    if (!pattern.endsWith('$')) {
      pattern = `${pattern}$`;
    }

    return {
      regex: new RegExp(pattern),
      paramNames,
    };
  }

  navigate(path, options = {}) {
    const { replace = false } = options;

    if (!replace) {
      window.history.pushState({ path }, '', path);
    } else {
      window.history.replaceState({ path }, '', path);
    }

    this.handleRoute(path);
  }

  handleRoute(path) {
    for (const route of this.routes) {
      const match = path.match(route.pattern.regex);
      if (match) {
        const params = {};
        route.pattern.paramNames.forEach((name, index) => {
          params[name] = match[index + 1];
        });

        if (route.options.requiresAuth) {
          const currentUser = stateManager.getState('currentUser');
          if (!currentUser) {
            this.navigate('/login', { replace: true });
            return;
          }
        }

        route.callback(params);
        return;
      }
    }

    const fallback = this.routes.find((r) => r.options.fallback);
    if (fallback) {
      fallback.callback({});
    }
  }

  _handlePopState(event) {
    const path = event.state?.path || window.location.pathname;
    this.handleRoute(path);
  }

  currentPath() {
    return window.location.pathname;
  }
}

export default Router;