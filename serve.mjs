// 本地静态预览服务器（零依赖，用 Bun 内置能力）。
// 用法：bun ./serve.mjs            默认 http://localhost:8000/
//       PORT=3000 bun ./serve.mjs  换端口
// 只服务仓库根目录的构建产物（index.html + assets/），与 GitHub Pages 一致。
import { resolve, sep } from "node:path";

const root = resolve(import.meta.dir);
const port = Number(process.env.PORT ?? 8000);

const server = Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = decodeURIComponent(url.pathname);
    const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const filePath = resolve(root, rel);
    // 防目录穿越：只允许根目录内文件
    if (filePath !== root && !filePath.startsWith(root + sep)) {
      return new Response("Forbidden", { status: 403 });
    }
    const file = Bun.file(filePath);
    if (await file.exists()) return new Response(file);
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`藤袭山之夜本地预览：http://localhost:${server.port}/  (Ctrl+C 停止)`);
