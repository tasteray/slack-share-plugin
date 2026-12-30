import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'slack-share-proxy',
    compatibilityDate: '2024-04-03', // the oldest date `cf dev` can run
    entrypoint: 'src/index.js',
    // `npm run tail` streams only what Workers Logs records.
    observability: { enabled: true },
    env: {
      // Default channel name (without #): customize for your organization.
      DEFAULT_CHANNEL: bindings.text('general'),
      SLACK_BOT_TOKEN: bindings.secret(),
      API_KEY: bindings.secret(),
    },
  },
});
