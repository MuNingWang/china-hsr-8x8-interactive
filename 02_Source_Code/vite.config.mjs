import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import fs from "node:fs";

const MNR_STANDARD_MAP_SOURCE = process.env.MNR_STANDARD_MAP_SOURCE
  ?? "D:/China_HSR_8x8_Interactive/中国地图 1∶1000万 (界线版 无邻国 无河流 线划(二).jpg";

function mnrMapSourcePlugin() {
  const virtualId = "virtual:mnr-standard-map";
  const resolvedId = `\0${virtualId}`;
  return {
    name: "mnr-standard-map-source",
    resolveId(id) {
      return id === virtualId ? resolvedId : undefined;
    },
    load(id) {
      if (id !== resolvedId) return undefined;
      if (!fs.existsSync(MNR_STANDARD_MAP_SOURCE)) {
        throw new Error(`MNR standard map source not found: ${MNR_STANDARD_MAP_SOURCE}`);
      }
      const base64 = fs.readFileSync(MNR_STANDARD_MAP_SOURCE).toString("base64");
      return `export default "data:image/jpeg;base64,${base64}";`;
    },
  };
}

export default defineConfig({
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [mnrMapSourcePlugin(), react(), viteSingleFile()],
  build: {
    target: "es2020",
    assetsInlineLimit: 10000000,
  },
});
