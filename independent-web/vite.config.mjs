import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "tailwindcss";
import autoprefixer from "autoprefixer";
import {fileURLToPath} from "node:url";
const file=p=>fileURLToPath(new URL(p,import.meta.url));
export default defineConfig({
 root:file("./"),
 plugins:[react()],
 resolve:{dedupe:["react","react-dom","lucide-react","clsx","tailwind-merge"],alias:[
 {find:"@/lib/game-fns",replacement:file("./game-client.mjs")},
 {find:"@/lib/WalletContext",replacement:file("./Wallet.jsx")},
 {find:"@",replacement:file("../src/")}
 ]},
 css:{postcss:{plugins:[tailwind({config:file("./tailwind.config.mjs")}),autoprefixer()]}},
 build:{outDir:file("../dist/independent"),emptyOutDir:true},
 server:{host:"127.0.0.1",strictPort:true}
});
