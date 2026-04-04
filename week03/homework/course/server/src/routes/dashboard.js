import Router from '@koa/router';
import db from '../database/db.js';
import { authenticateToken } from '../middleware/auth.js';
import { success } from '../utils/response.js';

const router = new Router();

router.get('/', authenticateToken, async (ctx) => {
  // 1. 统计概览 stats
  const totalCourses = db.prepare('SELECT COUNT(*) as count FROM courses').get().count;
  const publishedCourses = db.prepare("SELECT COUNT(*) as count FROM courses WHERE status = 'published'").get().count;
  const totalStudents = db.prepare('SELECT COUNT(*) as count FROM students').get().count;
  const activeStudents = db.prepare("SELECT COUNT(*) as count FROM students WHERE status = 'active'").get().count;

  const publishRate = totalCourses > 0 ? Math.round((publishedCourses / totalCourses) * 100) : 0;
  const activeRate = totalStudents > 0 ? Math.round((activeStudents / totalStudents) * 100) : 0;

  // 2. 课程选课人数 TOP 8（柱状图）
  const courses = db.prepare('SELECT id, name, student_count FROM courses ORDER BY student_count DESC LIMIT 8').all();
  const enrollment = courses.map(c => ({
    name: c.name,
    value: c.student_count
  }));

  // 3. 近7天学习活跃度（折线图，双折线：学生数+学习时长）
  const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const activity = [];
  // 模拟老师参考图的波动数据
  const studentData = [8, 10, 12, 15, 13, 16, 14];
  const durationData = [12, 10, 15, 13, 14, 16, 15];

  days.forEach((label, index) => {
    activity.push(
      { label, type: 'students', value: studentData[index] },
      { label, type: 'duration', value: durationData[index] }
    );
  });

  // 4. 学生状态分布（饼图）
  const statusDist = [
    { name: '活跃', value: activeStudents },
    { name: '非活跃', value: totalStudents - activeStudents }
  ];

  // 5. 课程分类分布（饼图）
  const categories = db.prepare("SELECT category, COUNT(*) as count FROM courses WHERE category != '' GROUP BY category").all();
  const categoryDist = categories.map(c => ({
    name: c.category,
    value: c.count
  }));

  // 6. 组装完整响应
  success(ctx, {
    stats: {
      totalCourses,
      publishedCourses,
      totalStudents,
      activeStudents,
      publishRate,
      activeRate
    },
    charts: {
      enrollment,
      activity,
      statusDist,
      categoryDist
    }
  });
});

export default router;