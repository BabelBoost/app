import { defineConfig } from 'vite';

// One script for the Shopify section in shopify/. Built with npm run build:shop.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist-shop',
    lib: { entry: 'src/embed.ts', formats: ['iife'], name: 'FuelPrices', fileName: () => 'fuel-prices.js' },
  },
});
