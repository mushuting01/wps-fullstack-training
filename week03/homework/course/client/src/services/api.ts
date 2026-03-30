import request from '../utils/request';

// 登录
export const login = (data: { username: string; password: string }) =>
  request.post('/auth/login', data);

// 工作台
export const getDashboard = () =>
  request.get('/dashboard');

// 课程
export const getCourses = (params?: any) =>
  request.get('/courses', { params });

export const getCourseCategories = () =>
  request.get('/courses/categories');

export const createCourse = (data: any) =>
  request.post('/courses', data);

export const updateCourse = (id: number, data: any) =>
  request.put(`/courses/${id}`, data);

export const deleteCourse = (id: number) =>
  request.delete(`/courses/${id}`);

export const toggleCourseStatus = (id: number) =>
  request.patch(`/courses/${id}/status`);

// 学生
export const getStudents = (params?: any) =>
  request.get('/students', { params });

export const getStudentClasses = () =>
  request.get('/students/classes');

export const createStudent = (data: any) =>
  request.post('/students', data);

export const updateStudent = (id: number, data: any) =>
  request.put(`/students/${id}`, data);

export const deleteStudent = (id: number) =>
  request.delete(`/students/${id}`);

// 学习总结
export const getSummary = () =>
  request.get('/summary');