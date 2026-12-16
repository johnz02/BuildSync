import vue from "@vitejs/plugin-vue";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default { plugins: [vue(), tailwind(), viteSingleFile()] };
