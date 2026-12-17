import { defineConfig } from 'cf/config';

export default defineConfig({
  accountId: '41a0ad2fc40acf6d7f746e2fce5abf42',
  worker: {
    name: 'triveni-dsc-portal',
    compatibilityDate: '2026-12-01',
    assets: {
      notFoundHandling: 'single-page-application',
    },
  },
});
