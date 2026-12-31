import '@fontsource-variable/overpass/wght.css';
import { mount } from './app';
import './page.css';
import './style.css';

mount(document.querySelector<HTMLElement>('#app')!, { ownsPage: true });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void (async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      const { active } = await navigator.serviceWorker.ready;
      await document.fonts.ready;
      active?.postMessage([
        ...performance.getEntriesByType('resource').map((r) => r.name),
        ...['./manifest.webmanifest', './icon-192.png'].map((p) => new URL(p, location.href).href),
      ].filter((u) => u.startsWith(new URL('./', location.href).href) && !u.endsWith('/sw.js')));
    } catch { /* the page works without offline support */ }
  })();
}
