import { useEffect, useState } from 'react';
import { Table, Button, Input, Select, Modal, Form, message, Popconfirm, Space, Checkbox, Pagination, Tag } from 'antd';
import { SearchOutlined, PlusOutlined } from '@ant-design/icons';
import { getStudents, getStudentClasses, getCourses, createStudent, updateStudent, deleteStudent } from '../services/api';

const { Search } = Input;
const { Option } = Select;

export default function Students() {
  const [list, setList] = useState<any[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [visible, setVisible] = useState(false);
  const [form] = Form.useForm();
  const [id, setId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // 筛选
  const [keyword, setKeyword] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getStudents({
        page: currentPage,
        pageSize,
        keyword,
        // ✅ 这里！！！！！！！！！！！！！！！！！！！！！！！！！！！
        className: selectedClass,   // 👈 👈 👈 改对了！
        status: selectedStatus,
      });
      setList(res.list || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    getStudentClasses().then(res => setClasses(res || []));
    getCourses().then(res => setCourses(res.list || []));
  }, [currentPage, pageSize, keyword, selectedClass, selectedStatus]);

  const handleSearch = (value: string) => {
    setKeyword(value);
    setCurrentPage(1);
  };

  const handleClassChange = (value: string) => {
    setSelectedClass(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value: string) => {
    setSelectedStatus(value);
    setCurrentPage(1);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (id) {
        await updateStudent(id, values);
        message.success('修改成功');
      } else {
        await createStudent(values);
        message.success('创建成功');
      }
      setVisible(false);
      setCurrentPage(1);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    await deleteStudent(id);
    message.success('删除成功');
    if (list.length === 1 && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
    loadData();
  };

  const columns = [
    { title: '姓名', dataIndex: 'name' },
    { title: '学号', dataIndex: 'student_no' },
    { title: '班级', dataIndex: 'class_name' },
    { title: '联系方式', dataIndex: 'phone' },
    { 
      title: '状态', 
      dataIndex: 'status',
      render: s => <Tag color={s === 'active' ? 'green' : 'red'}>{s === 'active' ? '活跃' : '非活跃'}</Tag>
    },
    {
      title: '操作',
      render: r => (
        <Space>
          <Button onClick={() => { setId(r.id); form.setFieldsValue(r); setVisible(true); }}>编辑</Button>
          <Popconfirm
            title="确定删除该学生吗？"
            onConfirm={() => handleDelete(r.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button danger>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center' }}>
        <Search
          placeholder="搜索姓名/学号"
          onSearch={handleSearch}
          style={{ width: 260 }}
          enterButton={<SearchOutlined />}
        />

        <Select
          placeholder="全部班级"
          style={{ width: 160 }}
          value={selectedClass}
          onChange={handleClassChange}
          allowClear
        >
          <Option value="">全部班级</Option>
          {classes.map(c => (
            <Option key={c} value={c}>{c}</Option>
          ))}
        </Select>

        <Select
          placeholder="全部状态"
          style={{ width: 140 }}
          value={selectedStatus}
          onChange={handleStatusChange}
          allowClear
        >
          <Option value="">全部状态</Option>
          <Option value="active">活跃</Option>
          <Option value="inactive">非活跃</Option>
        </Select>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          style={{ marginLeft: 'auto' }}
          onClick={() => {
            setVisible(true);
            form.resetFields();
            setId(null);
          }}
        >
          新增学生
        </Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={list}
        columns={columns}
        pagination={false}
      />

      <div style={{ marginTop: 16, textAlign: 'right' }}>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={total}
          onChange={(p, s) => {
            setCurrentPage(p);
            setPageSize(s);
          }}
          showSizeChanger
          pageSizeOptions={['10', '20', '50']}
          showTotal={(total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`}
        />
      </div>

      <Modal open={visible} onCancel={() => setVisible(false)} onOk={handleOk} title={id ? '编辑学生' : '新增学生'} width={600}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="student_no" label="学号" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="class_name" label="班级">
            <Select>{classes.map(c => <Option key={c} value={c}>{c}</Option>)}</Select>
          </Form.Item>
          <Form.Item name="phone" label="联系方式"><Input placeholder="请输入手机号" /></Form.Item>
          <Form.Item name="status" label="状态" initialValue="active">
            <Select><Option value="active">活跃</Option><Option value="inactive">非活跃</Option></Select>
          </Form.Item>
          <Form.Item name="course_ids" label="所选课程">
            <Checkbox.Group>
              {courses.map(c => <Checkbox key={c.id} value={c.id}>{c.name}</Checkbox>)}
            </Checkbox.Group>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}