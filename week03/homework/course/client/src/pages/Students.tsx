import { useEffect, useState } from 'react';
import { Table, Button, Input, Select, Modal, Form, message, Popconfirm, Space, Checkbox } from 'antd';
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

  const loadData = async (params?: any) => {
    setLoading(true);
    try {
      const res = await getStudents(params);
      setList(res.list || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    getStudentClasses().then(res => setClasses(res || []));
    getCourses().then(res => setCourses(res.list || []));
  }, []);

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
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    await deleteStudent(id);
    message.success('删除成功');
    loadData();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Search placeholder="搜索学生" onSearch={v => loadData({ keyword: v })} style={{ width: 260 }} />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => {
          setVisible(true);
          form.resetFields();
          setId(null);
        }}>新增学生</Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={list}
        columns={[
          { title: '姓名', dataIndex: 'name' },
          { title: '学号', dataIndex: 'student_no' },
          { title: '班级', dataIndex: 'class_name' },
          { title: '状态', dataIndex: 'status' },
          {
            title: '操作',
            render: r => (
              <Space>
                <Button onClick={() => { setId(r.id); form.setFieldsValue(r); setVisible(true); }}>编辑</Button>
                <Popconfirm onConfirm={() => handleDelete(r.id)}>
                  <Button danger>删除</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />

      <Modal open={visible} onCancel={() => setVisible(false)} onOk={handleOk} title={id ? '编辑学生' : '新增学生'} width={600}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="student_no" label="学号" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="class_name" label="班级">
            <Select>{classes.map(c => <Option key={c} value={c}>{c}</Option>)}</Select>
          </Form.Item>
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