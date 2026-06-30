module.exports = {
  apps: [
    {
      name: 'admin-system',
      script: 'server/server.js',
      cwd: '/home/mall/contecigar-admin-system-deploy',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
        JWT_SECRET: 'replace-with-a-long-random-secret'
      }
    }
  ]
};
