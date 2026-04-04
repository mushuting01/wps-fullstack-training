import { useEffect, useState } from 'react';
import { Card, Typography, Spin, message } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import { getSummary } from '../services/api';
import { marked } from 'marked';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';

const { Title } = Typography;

// 配置 marked 高亮和换行
marked.setOptions({
  highlight: (code: string) => hljs.highlightAuto(code).value,
  breaks: true,
  gfm: true,
});

// 复制代码函数
const copyCode = (code: string) => {
  navigator.clipboard.writeText(code).then(() => {
    message.success('复制成功');
  }).catch(() => {
    message.error('复制失败');
  });
};

export default function Summary() {
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSummary()
      .then((res: any) => { // 👈 只加了 : any 修复报错
        const rawHtml = marked.parse(res.content || '') as string;

        const processedHtml = rawHtml.replace(
          /<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g,
          (match, code) => {
            const cleanCode = code.replace(/<\/?[^>]+(>|$)/g, '');
            return `
              <div style="position: relative; margin: 16px 0;">
                <button 
                  onclick="copyCode(\`${cleanCode.replace(/`/g, '\\`')}\`)"
                  style="
                    position: absolute;
                    top: 8px;
                    right: 8px;
                    padding: 4px 12px;
                    background: rgba(255,255,255,0.1);
                    border: 1px solid rgba(255,255,255,0.2);
                    border-radius: 4px;
                    color: #fff;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 14px;
                  "
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                  复制
                </button>
                ${match}
              </div>
            `;
          }
        );
        setHtml(processedHtml);
        (window as any).copyCode = copyCode;
        setTimeout(() => hljs.highlightAll(), 0);
      })
      .catch(err => {
        console.error('加载学习总结失败:', err);
        setHtml('<p style="color: #ff4d4f;">加载学习总结失败，请稍后重试</p>');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: 24, minHeight: '100vh' }}>
      <Title level={2}>学习总结</Title>
      <Card style={{ marginTop: 16, borderRadius: 8 }}>
        <Spin spinning={loading}>
          <div 
            dangerouslySetInnerHTML={{ __html: html }} 
            style={{ lineHeight: 1.8, fontSize: 16 }}
          />
        </Spin>
      </Card>
    </div>
  );
}