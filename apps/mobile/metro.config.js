const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Drizzle's expo migrator imports the generated .sql migration files.
config.resolver.sourceExts.push('sql');
// Web only: expo-sqlite runs SQLite as WebAssembly in a worker, which needs the .wasm asset
// and cross-origin isolation (SharedArrayBuffer).
config.resolver.assetExts.push('wasm');
// Expo's dev server answers "/" before Metro's middleware, so the isolation headers are added to
// every response of this dev-server process. shortcut: dev server only; a hosted web build must
// send the same two headers from its own server.
const { ServerResponse } = require('node:http');
const writeHead = ServerResponse.prototype.writeHead;
ServerResponse.prototype.writeHead = function (...args) {
  if (!this.headersSent) {
    this.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    this.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  }
  return writeHead.apply(this, args);
};

module.exports = config;
