import { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Statistic } from 'antd';
import { Bar, Line, Pie } from '@ant-design/plots';

const { Title } = Typography;

export default function Dashboard() {
  // 完全匹配老师截图的模拟数据
  const mockData = {
    stats: {
      totalCourses: 13,
      publishedCourses: 11,
      totalStudents: 20,
      activeStudents: 18,
      publishRate: 85,
      activeRate: 90,
    },
    charts: {
      // 柱状图：课程选课人数TOP8（老师截图的递减柱状）
      enrollment: [
        { name: '课程1', value: 50 },
        { name: '课程2', value: 45 },
        { name: '课程3', value: 40 },
        { name: '课程4', value: 35 },
        { name: '课程5', value: 30 },
        { name: '课程6', value: 25 },
        { name: '课程7', value: 20 },
        { name: '课程8', value: 15 },
      ],
      // 折线图：近7天活跃度（双折线，蓝线学生，绿线时长）
      activity: [
        { label: '周一', type: 'students', value: 8 },
        { label: '周一', type: 'duration', value: 6 },
        { label: '周二', type: 'students', value: 10 },
        { label: '周二', type: 'duration', value: 7 },
        { label: '周三', type: 'students', value: 9 },
        { label: '周三', type: 'duration', value: 5 },
        { label: '周四', type: 'students', value: 12 },
        { label: '周四', type: 'duration', value: 8 },
        { label: '周五', type: 'students', value: 11 },
        { label: '周五', type: 'duration', value: 7 },
        { label: '周六', type: 'students', value: 14 },
        { label: '周六', type: 'duration', value: 9 },
        { label: '周日', type: 'students', value: 12 },
        { label: '周日', type: 'duration', value: 8 },
      ],
      // 学生状态饼图（老师截图的小饼，内标签）
      statusDist: [
        { name: '活跃', value: 18 },
        { name: '非活跃', value: 2 },
      ],
      // 课程分类饼图（老师截图的多分类小饼）
      categoryDist: [
        { name: '前端', value: 4 },
        { name: '后端', value: 3 },
        { name: '数据库', value: 2 },
        { name: '其他', value: 4 },
      ],
    },
  };

  const [data] = useState(mockData);

  // 柱状图配置（老师截图的横向柱状、浅蓝、无图例、虚线框）
  const barConfig = {
    data: data.charts.enrollment,
    xField: 'value',
    yField: 'name',
    seriesField: 'name',
    color: '#b3d8f4', // 老师截图的浅蓝
    legend: false,
    maxBarWidth: 24,
    axis: false, // 隐藏坐标轴，还原老师截图的极简样式
    interactions: [],
  };

  // 折线图配置（双折线、蓝绿、平滑、老师截图样式）
  const lineConfig = {
    data: data.charts.activity,
    xField: 'label',
    yField: 'value',
    seriesField: 'type',
    color: ['#4096ff', '#52c41a'],
    smooth: true,
    point: false,
    legend: false,
    axis: {
      x: {
        title: { text: '周一~周日' },
        line: { style: { stroke: '#aaa' } },
      },
      y: {
        title: false,
        line: false,
        grid: false,
      },
    },
  };

  // 学生状态饼图（老师截图的小饼、内标签、浅蓝/浅粉）
  const statusPieConfig = {
    data: data.charts.statusDist,
    angleField: 'value',
    colorField: 'name',
    radius: 0.6,
    color: ['#b3d8f4', '#ffccc7'],
    label: {
      type: 'inner',
      offset: '-20%',
      content: '{name}',
      style: { fontSize: 12, fill: '#333' },
    },
    legend: false,
    interactions: [],
  };

  // 课程分类饼图（老师截图的多分类小饼、内标签）
  const categoryPieConfig = {
    data: data.charts.categoryDist,
    angleField: 'value',
    colorField: 'name',
    radius: 0.6,
    color: ['#b3d8f4', '#ffd591', '#86e8cb', '#d3adf7'],
    label: {
      type: 'inner',
      offset: '-20%',
      content: '{name}',
      style: { fontSize: 10, fill: '#333' },
    },
    legend: false,
    interactions: [],
  };

  return (
    <div style={{ padding: 24, background: '#fff', minHeight: '100vh' }}>
      <Title level={2} style={{ marginBottom: 24, fontWeight: 600 }}>工作台</Title>

      {/* 顶部统计卡片（完全还原老师的图标、排版、样式） */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card bordered style={{ borderRadius: 8, height: '100%' }}>
            <Statistic
              title={<span style={{ fontSize: 16, color: '#666' }}>📚 课程总数</span>}
              value={data.stats.totalCourses}
              valueStyle={{ fontSize: 36, fontWeight: 'bold', color: '#1f2329' }}
              suffix={<span style={{ fontSize: 14, color: '#999', display: 'block', marginTop: 4 }}>/ 已发布 {data.stats.publishedCourses}</span>}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered style={{ borderRadius: 8, height: '100%' }}>
            <Statistic
              title={<span style={{ fontSize: 16, color: '#666' }}>👥 学生总数</span>}
              value={data.stats.totalStudents}
              valueStyle={{ fontSize: 36, fontWeight: 'bold', color: '#1f2329' }}
              suffix={<span style={{ fontSize: 14, color: '#999', display: 'block', marginTop: 4 }}>/ 活跃 {data.stats.activeStudents}</span>}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered style={{ borderRadius: 8, height: '100%' }}>
            <Statistic
              title={<span style={{ fontSize: 16, color: '#666' }}>📈 课程发布率</span>}
              value={data.stats.publishRate}
              valueStyle={{ fontSize: 36, fontWeight: 'bold', color: '#3f8600' }}
              suffix="%"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card bordered style={{ borderRadius: 8, height: '100%' }}>
            <Statistic
              title={<span style={{ fontSize: 16, color: '#666' }}>🔥 学生活跃度</span>}
              value={data.stats.activeRate}
              valueStyle={{ fontSize: 36, fontWeight: 'bold', color: '#cf1322' }}
              suffix="%"
            />
          </Card>
        </Col>
      </Row>

      {/* 第一行图表：柱状图 + 折线图（带虚线框） */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="课程选课人数 TOP 8" bordered style={{ borderRadius: 8 }}>
            <div style={{ 
              border: '2px dashed #ccc', 
              borderRadius: 8, 
              padding: 24, 
              background: '#fafafa' 
            }}>
              <Bar {...barConfig} />
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="近7天学习活跃度" bordered style={{ borderRadius: 8 }}>
            <div style={{ 
              border: '2px dashed #ccc', 
              borderRadius: 8, 
              padding: 24, 
              background: '#fafafa' 
            }}>
              <Line {...lineConfig} />
            </div>
          </Card>
        </Col>
      </Row>

      {/* 第二行图表：两个饼图（带虚线框） */}
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <Card title="学生状态分布" bordered style={{ borderRadius: 8 }}>
            <div style={{ 
              border: '2px dashed #ccc', 
              borderRadius: 8, 
              padding: 24, 
              background: '#fafafa' 
            }}>
              <Pie {...statusPieConfig} />
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="课程分类分布" bordered style={{ borderRadius: 8 }}>
            <div style={{ 
              border: '2px dashed #ccc', 
              borderRadius: 8, 
              padding: 24, 
              background: '#fafafa' 
            }}>
              <Pie {...categoryPieConfig} />
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}