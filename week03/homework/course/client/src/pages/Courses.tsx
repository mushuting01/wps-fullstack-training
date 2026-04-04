import { useEffect, useState } from 'react';
import { Table, Button, Input, InputNumber, Select, Modal, Form, message, Popconfirm, Space, Pagination } from 'antd';
import { SearchOutlined, PlusOutlined } from '@ant-design/icons';
import { getCourses, getCourseCategories, createCourse, updateCourse, deleteCourse, toggleCourseStatus } from '../services/api';

const { Search } = Input;
const { Option } = Select;

// 状态选项（用于筛选）
const STATUS_OPTIONS = [
  { label: '全部状态', value: '' },
  { label: '已发布', value: 'published' },
  { label: '草稿', value: 'draft' },
];

export default function Courses() {
  // 状态管理
  const [list, setList] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const [form] = Form.useForm();
  const [id, setId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // 分页、筛选、排序状态
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10); // 默认10条/页
  const [total, setTotal] = useState(0);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [sortField, setSortField] = useState<string | null>(null); // 排序字段（选课人数）
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null); // 排序方向

  // 加载课程列表（支持分页、筛选、排序）
  const loadData = async (params?: any) => {
    setLoading(true);
    try {
      // 构建请求参数：分页、筛选、排序
      const requestParams = {
        page: currentPage,
        pageSize,
        keyword: searchKeyword,
        category: selectedCategory,
        status: selectedStatus,
        sortField,
        sortOrder,
        ...params,
      };

      const res = await getCourses(requestParams);
      setList(res.list || []);
      setTotal(res.total || 0); // 后端返回总条数，用于分页
    } catch (err) {
      console.error('加载课程失败:', err);
      message.error('加载课程失败');
    } finally {
      setLoading(false);
    }
  };

  // 初始化加载
  useEffect(() => {
    loadData();
    getCourseCategories().then(res => setCategories(res || []));
  }, [currentPage, pageSize, searchKeyword, selectedCategory, selectedStatus, sortField, sortOrder]);

  // 搜索
  const handleSearch = (value: string) => {
    setSearchKeyword(value);
    setCurrentPage(1); // 搜索后重置到第一页
  };

  // 分类筛选变化
  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    setCurrentPage(1); // 筛选后重置到第一页
  };

  // 状态筛选变化
  const handleStatusChange = (value: string) => {
    setSelectedStatus(value);
    setCurrentPage(1); // 筛选后重置到第一页
  };

  // 排序变化（选课人数列）
  const handleSortChange = (pagination: any, filters: any, sorter: any) => {
    if (sorter.field === 'student_count') { // 只对选课人数列排序
      setSortField(sorter.field);
      setSortOrder(sorter.order === 'ascend' ? 'asc' : 'desc');
    } else {
      setSortField(null);
      setSortOrder(null);
    }
  };

  // 分页变化
  const handlePageChange = (page: number, size: number) => {
    setCurrentPage(page);
    setPageSize(size);
  };

  // 新增/编辑课程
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
      setCurrentPage(1); // 新增/编辑后重置到第一页，避免分页问题
      loadData(); // 刷新列表
    } catch (err) {
      console.error(err);
      message.error('操作失败');
    }
  };

  // 删除课程（带确认气泡）
  const handleDelete = async (id: number) => {
    await deleteCourse(id);
    message.success('删除成功');
    // 删除后如果当前页数据为空，自动跳转到上一页
    if (list.length === 1 && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else {
      loadData();
    }
  };

  // 切换状态
  const handleToggle = async (id: number) => {
    await toggleCourseStatus(id);
    message.success('状态已更新');
    loadData();
  };

  // 表格列配置
  const columns = [
    { title: '课程名', dataIndex: 'name', key: 'name' },
    { title: '分类', dataIndex: 'category', key: 'category' },
    { title: '课时', dataIndex: 'lesson_count', key: 'lesson_count' },
    { 
      title: '选课人数', 
      dataIndex: 'student_count', 
      key: 'student_count',
      sorter: true, // 开启排序
      sortDirections: ['ascend', 'descend'],
    },
    { 
      title: '状态', 
      dataIndex: 'status', 
      key: 'status', 
      render: s => s === 'published' ? '已发布' : '草稿' 
    },
    {
      title: '操作',
      key: 'action',
      render: r => (
        <Space>
          <Button onClick={() => { 
            setId(r.id); 
            form.setFieldsValue(r); 
            setVisible(true); 
          }}>
            编辑
          </Button>
          <Button onClick={() => handleToggle(r.id)}>切换状态</Button>
          {/* 删除按钮带确认气泡 */}
          <Popconfirm
            title="确定要删除该课程吗？"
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
      {/* 搜索、筛选栏 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
        <Space>
          <Search 
            placeholder="搜索课程名/讲师" 
            onSearch={handleSearch} 
            style={{ width: 260 }} 
            enterButton={<SearchOutlined />}
          />
          {/* 分类筛选 */}
          <Select 
            placeholder="全部分类" 
            style={{ width: 130 }}
            value={selectedCategory}
            onChange={handleCategoryChange}
            allowClear
          >
            <Option value="">全部分类</Option>
            {categories.map(c => (
              <Option key={c} value={c}>{c}</Option>
            ))}
          </Select>
          {/* 状态筛选 */}
          <Select
            placeholder="全部状态"
            style={{ width: 130 }}
            value={selectedStatus}
            onChange={handleStatusChange}
            options={STATUS_OPTIONS}
            allowClear
          />
        </Space>
        {/* 新增课程按钮 */}
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={() => {
            setVisible(true);
            form.resetFields();
            setId(null);
          }}
        >
          新增课程
        </Button>
      </div>

      {/* 课程列表表格 */}
      <Table
        rowKey="id"
        loading={loading}
        dataSource={list}
        columns={columns}
        onChange={handleSortChange} // 绑定排序事件
        pagination={false} // 自定义分页，支持调整每页条数
        scroll={{ x: 'max-content' }}
      />

      {/* 自定义分页组件（支持调整每页条数） */}
      <div style={{ marginTop: 16, textAlign: 'right' }}>
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={total}
          onChange={handlePageChange}
          showSizeChanger
          showQuickJumper
          showTotal={(total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`}
          pageSizeOptions={['10', '20', '50', '100']} // 可调整每页条数
        />
      </div>

      {/* 新增/编辑课程弹窗 */}
      <Modal
        open={visible}
        onCancel={() => setVisible(false)}
        onOk={handleOk}
        title={id ? '编辑课程' : '新增课程'}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="课程名" rules={[{ required: true, message: '请输入课程名' }]}>
            <Input placeholder="请输入课程名" />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <Select 
              placeholder="请选择分类" 
              options={categories.map(c => ({ label: c, value: c }))} 
            />
          </Form.Item>
          <Form.Item name="lesson_count" label="课时" rules={[{ required: true, message: '请输入课时' }]}>
            <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入课时" />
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