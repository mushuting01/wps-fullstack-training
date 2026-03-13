let isGenerating = false;
let abortController = null;
let apiKey = localStorage.getItem('LINGXI_API_KEY') || '';
let theme = localStorage.getItem('theme') || 'light';
document.documentElement.className = theme === 'dark' ? 'dark' : '';

const API_CONFIG = {
    url: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
    model: 'qwen-turbo'
};

document.addEventListener('DOMContentLoaded', () => {
    if (!apiKey) {
        const key = prompt('请输入阿里云百炼API Key（LINGXI_API_KEY）：');
        if (key) localStorage.setItem('LINGXI_API_KEY', key);
    }
    bindEvents();
});

function bindEvents() {
    // 主题切换
    document.querySelector('.icon-btn:nth-child(2)').addEventListener('click', () => {
        const newTheme = document.documentElement.className === 'dark' ? '' : 'dark';
        document.documentElement.className = newTheme;
        localStorage.setItem('theme', newTheme);
    });

    // 清除对话
    document.querySelector('.icon-btn:nth-child(3)').addEventListener('click', () => {
        document.getElementById('chatContainer').innerHTML = '';
        document.querySelector('.suggest-cards').classList.remove('hidden');
    });

    // 快捷卡片
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('click', () => {
            const text = card.querySelector('span').textContent;
            sendMessage(text);
        });
    });

    // 输入框发送
    const input = document.getElementById('messageInput');
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendMessage(input.value.trim());
            input.value = '';
        }
    });
}

async function sendMessage(text) {
    if (!text || isGenerating) return;
    if (!apiKey) return alert('请输入API Key');

    document.querySelector('.suggest-cards').classList.add('hidden');
    const chat = document.getElementById('chatContainer');
    chat.classList.remove('hidden');

    appendMsg(text, 'user');
    const aiMsg = appendMsg('', 'ai');
    const content = aiMsg.querySelector('.msg-content');
    isGenerating = true;

    try {
        abortController = new AbortController();
        const res = await fetch(API_CONFIG.url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: API_CONFIG.model,
                input: { messages: [{ role: 'user', content: text }] },
                parameters: { result_format: 'stream', incremental_output: true }
            }),
            signal: abortController.signal
        });

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let full = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value);
            const lines = chunk.split('\n').filter(l => l.startsWith('data:'));
            for (const l of lines) {
                try {
                    const data = JSON.parse(l.slice(5));
                    const cnt = data.output?.choices[0]?.message?.content;
                    if (cnt) {
                        full += cnt;
                        content.innerHTML = renderMarkdown(full);
                        addCopyBtn(content);
                    }
                } catch { }
            }
        }
    } catch (e) {
        content.innerHTML = '请求失败';
    } finally {
        isGenerating = false;
        abortController = null;
    }
}

function appendMsg(text, type) {
    const chat = document.getElementById('chatContainer');
    const div = document.createElement('div');
    div.className = `chat-msg ${type}`;
    div.innerHTML = `
    <div class="avatar"></div>
    <div class="msg-content">${type === 'ai' ? renderMarkdown(text) : text}</div>
  `;
    chat.appendChild(div);
    return div;
}

function renderMarkdown(t) {
    if (!t) return '';
    t = t.replace(/^# (.*$)/gm, '<h1>$1</h1>');
    t = t.replace(/^- (.*$)/gm, '<li>$1</li>');
    t = t.replace(/<li>.*<\/li>/gm, m => m.includes('</ul>') ? m : `<ul>${m}</ul>`);
    t = t.replace(/```([\s\S]*?)```/gm, '<pre><code>$1</code></pre>');
    return t;
}

function addCopyBtn(container) {
    container.querySelectorAll('pre').forEach(pre => {
        if (pre.querySelector('.copy-btn')) return;
        const btn = document.createElement('button');
        btn.className = 'copy-btn';
        btn.textContent = '复制';
        btn.onclick = () => navigator.clipboard.writeText(pre.querySelector('code').textContent);
        pre.appendChild(btn);
    });
}