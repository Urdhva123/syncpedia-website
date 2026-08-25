const fs = require("fs");
const path = require("path");

function loadEnvFile(filePath) {
  const out = {};
  try {
    const text = fs.readFileSync(filePath, "utf8");
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      out[key] = value;
    }
  } catch {
    // .env may be absent during local dry-runs
  }
  return out;
}

const cwd = "/var/www/syncpedia-community";
const fileEnv = loadEnvFile(path.join(cwd, ".env"));

module.exports = {
  apps: [
    {
      name: "syncpedia-community",
      cwd,
      script: ".output/server/index.mjs",
      exec_mode: "fork",
      instances: 1,
      max_memory_restart: "512M",
      time: true,
      env: {
        NODE_ENV: "production",
        PORT: fileEnv.PORT || "3001",
        HOST: fileEnv.HOST || "0.0.0.0",
        ...fileEnv,
      },
    },
  ],
};
