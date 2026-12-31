import { defineConfig, type Plugin } from 'vite';

/** Wraps the script in HTML that can be pasted into a shop's "Embed Code" section. */
function pasteable(): Plugin {
  return {
    name: 'pasteable',
    generateBundle(_, bundle) {
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type !== 'chunk') continue;
        // Plain ASCII survives any page encoding.
        const code = file.code.trim().replace(/<\/script/gi, '<\\/script')
          .replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
        delete bundle[name];
        this.emitFile({ type: 'asset', fileName: 'fuel-prices.html', source: `<div data-fuel-prices></div>\n<script>${code}</script>\n` });
      }
    },
  };
}

export default defineConfig({
  publicDir: false,
  plugins: [pasteable()],
  build: {
    outDir: 'embed',
    lib: { entry: 'src/embed.ts', formats: ['iife'], name: 'FuelPrices', fileName: () => 'fuel-prices.js' },
  },
});
