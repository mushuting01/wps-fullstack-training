import { Layout, Menu, Avatar, Dropdown, Typography } from 'antd';
import {
  DashboardOutlined,
  BookOutlined,
  UserOutlined,
  FileTextOutlined,
  DownOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: '工作台' },
    { key: '/courses', icon: <BookOutlined />, label: '课程管理' },
    { key: '/students', icon: <UserOutlined />, label: '学生管理' },
    { key: '/summary', icon: <FileTextOutlined />, label: '学习总结' },
  ];

  const userMenu = {
    items: [{ key: 'logout', label: '退出登录' }],
    onClick: () => {
      localStorage.removeItem('token');
      navigate('/login');
    },
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={200} style={{ background: '#fff', borderRight: '1px solid #e5e7eb' }}>
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid #e5e7eb' }}>
          <Title level={4} style={{ margin: 0 }}>学习管理平台</Title>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ height: '100%', border: 'none' }}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px' }}>
          <div />
          <Dropdown menu={userMenu}>
            <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <Avatar size="small" icon={<UserOutlined />} style={{ marginRight: 8 }} />
              <span>管理员</span>
              <DownOutlined style={{ marginLeft: 4, fontSize: 12 }} />
            </div>
          </Dropdown>
        </Header>
        <Content style={{ padding: 24, background: '#f9fafb' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}