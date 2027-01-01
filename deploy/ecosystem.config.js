module.exports = {
  apps: [
    {
      name: 'service-manager',
      cwd: '/opt/service-manager/current/server',
      script: 'dist/index.js',
      node_args: '--env-file=/opt/service-manager/shared/.env',
      env: { NODE_ENV: 'production', TZ: 'Asia/Kolkata' },
    },
  ],
};
