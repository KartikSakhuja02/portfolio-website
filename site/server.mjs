// Self-hosted production entry point. The HTTP implementation is shared with local development.
process.env.NODE_ENV = 'production';
await import('./dev/server.mjs');
