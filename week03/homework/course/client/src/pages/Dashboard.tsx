import { useEffect, useState } from 'react';
import { Card, Row, Col, Typography } from 'antd';
import { Bar, Line } from '@ant-design/plots';
import { getDashboard } from '../services/api';

const { Title } = Typography;

export default function Dashboard() {
  const [data, setData] = useState<any>({});

  useEffect(() => {
    getDashboard().then(res => setData(res || {}));
  }, []);

  return (
    <div>
      <Title level={2}>工作台</Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}><Card>课程总数 {data.stats?.totalCourses || 0}</Card></Col>
        <Col span={6}><Card>学生总数 {data.stats?.totalStudents || 0}</Card></Col>
        <Col span={6}><Card>发布率 {data.stats?.publishRate || 0}%</Card></Col>
        <Col span={6}><Card>活跃度 {data.stats?.activeRate || 0}%</Card></Col>
      </Row>
      <Row gutter={[16, 16]}>
        <Col span={12}><Card title="课程学习人数"><Bar data={data.charts?.enrollment || []} xField="name" yField="value" /></Card></Col>
        <Col span={12}><Card title="近7天活跃度"><Line data={data.charts?.activity || []} xField="label" yField="students" /></Card></Col>
      </Row>
    </div>
  );
}