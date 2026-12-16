import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
const file=p=>fileURLToPath(new URL(p,import.meta.url));
export default defineConfig({
  root:file("./independent-web/"),
  plugins:[react()],
  resolve:{alias:[
    {find:"@/lib/game-fns",replacement:file("./independent-web/game-client.mjs")},
    {find:"@/lib/WalletContext",replacement:file("./independent-web/Wallet.jsx")},
    {find:"@",replacement:file("./src/")}
  ]},
  css:{postcss:file("./")},
  build:{outDir:file("./dist/independent"),emptyOutDir:true},
  server:{host:"127.0.0.1",strictPort:true}
});
