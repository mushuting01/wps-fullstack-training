import { useEffect, useState } from 'react';
import { Table, Button, Input, InputNumber, Select, Modal, Form, message, Popconfirm, Space } from 'antd';
import { SearchOutlined, PlusOutlined } from '@ant-design/icons';
import { getCourses, getCourseCategories, createCourse, updateCourse, deleteCourse, toggleCourseStatus } from '../services/api';

const { Search } = Input;
const { Option } = Select;

export default function Courses() {
  const [list, setList] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const [form] = Form.useForm();
  const [id, setId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = async (params?: any) => {
    setLoading(true);
    try {
      const res = await getCourses(params);
      setList(res.list || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    getCourseCategories().then(res => setCategories(res || []));
  }, []);

  const handleSearch = (value: string) => {
    loadData({ keyword: value });
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (id) {
        await updateCourse(id, values);
        message.success('修改成功');
      } else {
        await createCourse(values);
        message.success('创建成功');
      }
      setVisible(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    await deleteCourse(id);
    message.success('删除成功');
    loadData();
  };

  const handleToggle = async (id: number) => {
    await toggleCourseStatus(id);
    message.success('状态已更新');
    loadData();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Space>
          <Search placeholder="搜索课程" onSearch={handleSearch} style={{ width: 260 }} />
          <Select placeholder="全部分类" style={{ width: 130 }}>
            {categories.map(c => (
              <Option key={c} value={c}>{c}</Option>
            ))}
          </Select>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => {
          setVisible(true);
          form.resetFields();
          setId(null);
        }}>新增课程</Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={list}
        columns={[
          { title: '课程名', dataIndex: 'name' },
          { title: '分类', dataIndex: 'category' },
          { title: '课时', dataIndex: 'lesson_count' },
          { title: '状态', dataIndex: 'status', render: s => s === 'published' ? '已发布' : '草稿' },
          {
            title: '操作',
            render: r => (
              <Space>
                <Button onClick={() => { setId(r.id); form.setFieldsValue(r); setVisible(true); }}>编辑</Button>
                <Button onClick={() => handleToggle(r.id)}>切换状态</Button>
                <Popconfirm onConfirm={() => handleDelete(r.id)}>
                  <Button danger>删除</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />

      <Modal
        open={visible}
        onCancel={() => setVisible(false)}
        onOk={handleOk}
        title={id ? '编辑课程' : '新增课程'}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="课程名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <Select options={categories.map(c => ({ label: c, value: c }))} />
          </Form.Item>
          <Form.Item name="lesson_count" label="课时">
            <InputNumber min={1} />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="draft">
            <Select>
              <Option value="draft">草稿</Option>
              <Option value="published">已发布</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}