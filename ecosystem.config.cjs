module.exports = {
  apps: [{
    name: '733-portfolio',
    script: 'server.js',
    cwd: __dirname,
    env: { NODE_ENV: 'production', PORT: 3005 },
    max_memory_restart: '200M',
  }],
};
