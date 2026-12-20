module.exports = {
  apps: [
    {
      name: "techfixunlocker",
      script: "/opt/techfixunlocker/start.sh",
      cwd: "/opt/techfixunlocker/current",
      interpreter: "none",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      uid: "techfix",
      gid: "techfix",
      out_file: "/opt/techfixunlocker/logs/out.log",
      error_file: "/opt/techfixunlocker/logs/error.log",
      env: {
        NODE_ENV: "production",
        HOST: "127.0.0.1",
        PORT: "3000"
      }
    }
  ]
};