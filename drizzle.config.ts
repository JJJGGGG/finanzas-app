const { defineConfig } = require('drizzle-kit');

module.exports = defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts', 
  out: './drizzle', 
  driver: 'expo',
});