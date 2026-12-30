import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'slack-share-proxy',
    compatibilityDate: '2024-04-03', // the oldest date `cf dev` can run
    entrypoint: 'src/index.js',
    env: {
      // Default channel name (without #): customize for your organization.
      DEFAULT_CHANNEL: bindings.text('general'),
      // Secrets, set with `cf workers secrets update <NAME> --worker slack-share-proxy`.
      SLACK_BOT_TOKEN: bindings.secret(),
      API_KEY: bindings.secret(),
    },
  },
});
