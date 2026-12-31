import { mount } from './app';
import css from './style.css?inline';

// A shadow root keeps the shop theme's styles and the app's styles apart.
for (const host of document.querySelectorAll<HTMLElement>('[data-fuel-prices]')) {
  if (host.shadowRoot) continue;
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  // Many shop themes change the root font size, which would shrink every rem.
  style.textContent = css.replace(/([\d.]+)rem\b/g, (_, n: string) => `${Number(n) * 16}px`);
  const app = document.createElement('div');
  app.id = 'app';
  root.append(style, app);
  mount(app, { ownsPage: false });
  break;
}
