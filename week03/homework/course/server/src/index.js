import Koa from 'koa';
import Router from '@koa/router';
import cors from '@koa/cors';
import bodyParser from 'koa-bodyparser';
import { initDatabase } from './database/init.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import courseRoutes from './routes/courses.js';
import studentRoutes from './routes/students.js';
import summaryRoutes from './routes/summary.js';
import staticRoutes from './routes/static.js';
import serve from 'koa-static';
import path from 'path';
import fs from 'fs';

const app = new Koa();
const router = new Router();

initDatabase();

app.use(cors({ credentials: true }));
app.use(bodyParser());

// ✅ 核心：托管前端 dist 文件夹（路径绝对正确，适配ES模块）
app.use(serve(path.join(process.cwd(), 'dist')));

// 错误处理中间件（保留你原有的，不动）
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    const status = err.status || 500;
    ctx.status = status;
    ctx.body = { code: status, msg: err.message || '服务器内部错误', data: null };
    console.error(`[${new Date().toISOString()}] ${err.message}`);
  }
});

// 接口路由（保留你原有的，不动）
router.use('/api/auth', authRoutes.routes());
router.use('/api/dashboard', dashboardRoutes.routes());
router.use('/api/courses', courseRoutes.routes());
router.use('/api/students', studentRoutes.routes());
router.use('/api/summary', summaryRoutes.routes());
router.use('/api/static', staticRoutes.routes());

app.use(router.routes());
app.use(router.allowedMethods());

// ✅ 兜底：SPA路由兜底，解决刷新404问题
app.use(async (ctx, next) => {
  if (ctx.path.startsWith('/api')) return next();
  ctx.type = 'html';
  ctx.body = fs.readFileSync(path.join(process.cwd(), 'dist/index.html'), 'utf8');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`服务端已启动: http://localhost:${PORT}`);
});