import { useEffect, useState } from 'react';
import { Card, Typography } from 'antd';
import { getSummary } from '../services/api';
import { marked } from 'marked';
import hljs from 'highlight.js';
import 'highlight.js/styles/github.css';

const { Title } = Typography;

marked.setOptions({
  highlight: (code: string) => hljs.highlightAuto(code).value,
  breaks: true
});

export default function Summary() {
  const [html, setHtml] = useState('');

  useEffect(() => {
    getSummary().then(res => {
      setHtml(marked.parse(res.content || '') as string);
    });
  }, []);

  return (
    <div>
      <Title level={2}>学习总结</Title>
      <Card>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </Card>
    </div>
  );
}