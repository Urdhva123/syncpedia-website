module.exports = {
  apps: [
    {
      name: "syncpedia-community",
      cwd: "/var/www/syncpedia-community",
      script: ".output/server/index.mjs",
      exec_mode: "fork",
      instances: 1,
      max_memory_restart: "512M",
      time: true,
      env: {
        NODE_ENV: "production",
        PORT: "3001",
        HOST: "0.0.0.0",
      },
    },
  ],
};
