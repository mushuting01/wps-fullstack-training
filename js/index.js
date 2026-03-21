// 等待页面DOM完全加载后执行所有逻辑
document.addEventListener('DOMContentLoaded', () => {
    // ========== 1. 获取所有核心DOM元素 ==========
    const userInput = document.getElementById('userInput');
    const sendStopBtn = document.getElementById('sendStopBtn');
    const uploadImageBtn = document.getElementById('uploadImageBtn');
    const imageUpload = document.getElementById('imageUpload');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const themeToggleBottom = document.getElementById('themeToggleBottom');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const messagesArea = document.getElementById('messagesArea');
    const welcomeArea = document.querySelector('.welcome');
    const suggestionCards = document.querySelectorAll('.card');

    // ========== 2. 全局状态管理 ==========
    let isGenerating = false;     // AI是否正在生成回复
    let hasImage = false;         // 是否上传了图片
    let thinkingMessage = null;   // 存储"思考中..."的消息节点
    let apiAbortController = null;// 用于终止阿里云API请求

    // ========== 3. API Key 本地存储（固定键名：LINGXI_API_KEY） ==========
    // 读取本地存储的阿里云百炼API Key
    function getAliApiKey() {
        return localStorage.getItem('LINGXI_API_KEY') || '';
    }

    // 保存API Key到本地存储
    function saveAliApiKey(key) {
        if (key.trim()) {
            localStorage.setItem('LINGXI_API_KEY', key.trim());
            alert('阿里云百炼API Key 保存成功！');
        } else {
            localStorage.removeItem('LINGXI_API_KEY');
            alert('API Key 已清空！');
        }
    }

    // 弹出API Key输入弹窗
    function showApiKeyModal() {
        const currentKey = getAliApiKey();
        const keyInput = prompt(
            '请输入阿里云百炼API Key（从百炼控制台获取）：',
            currentKey || ''
        );
        if (keyInput !== null) {
            saveAliApiKey(keyInput);
        }
    }

    // ========== 4. 工具函数：输入框自动调整高度 ==========
    function autoResizeTextarea() {
        if (!userInput) return;
        userInput.style.height = 'auto';
        const minHeight = 40;
        const maxHeight = 120;
        const scrollHeight = Math.min(Math.max(userInput.scrollHeight, minHeight), maxHeight);
        userInput.style.height = `${scrollHeight}px`;
    }

    // ========== 5. 发送按钮显示/隐藏逻辑 ==========
    function updateSendBtnVisibility() {
        if (!sendStopBtn || !userInput) return;
        const hasText = userInput.value.trim() !== '';
        sendStopBtn.classList.toggle('hidden', !(hasText || hasImage) && !isGenerating);
    }

    // ========== 6. 键盘事件：Enter发送 / Shift+Enter换行 ==========
    if (userInput) {
        userInput.addEventListener('input', () => {
            autoResizeTextarea();
            updateSendBtnVisibility();
        });

        userInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if (!e.shiftKey) {
                    e.preventDefault();
                    if (sendStopBtn && !sendStopBtn.classList.contains('hidden')) {
                        sendStopBtn.click();
                    }
                } else {
                    setTimeout(autoResizeTextarea, 0);
                }
            }
        });
        autoResizeTextarea(); // 初始化输入框高度
    }

    // ========== 7. 渲染聊天消息（带头像+左右布局） ==========
    function addMessage(role, content = '') {
        if (!messagesArea) {
            console.error('messagesArea DOM元素未找到！');
            return null;
        }

        // 创建消息外层容器
        const messageItem = document.createElement('div');
        messageItem.className = `message-item ${role}-message`;

        // AI消息：添加灵犀圆形头像（靠左）
        if (role === 'ai') {
            const avatar = document.createElement('div');
            avatar.className = 'ai-avatar';
            // 灵犀官方头像地址（圆形，直接用）
            avatar.innerHTML = `
                <img src="https://p9-flow-imagex-sign.byteimg.com/tos-cn-i-a9rns2rl98/2cafffeb3ede4333af5504305f97e7e4.png~tplv-a9rns2rl98-image.png?lk3s=8e244e95&rcl=20260320133654931B4482DC8BE706497D&rrcfp=dafada99&x-expires=2090209015&x-signature=WrzseSZxpAruBgPttKU%2FfvrDDSk%3D" 
                     alt="灵犀AI" 
                     class="ai-avatar-img">
            `;
            messageItem.appendChild(avatar);
        }
        // 用户消息：添加用户头像（靠右）
        else if (role === 'user') {
            const userAvatar = document.createElement('div');
            userAvatar.className = 'user-avatar';
            userAvatar.innerHTML = '<i class="fas fa-user"></i>';
            messageItem.appendChild(userAvatar);
        }

        // 创建消息气泡内容
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.innerHTML = content.replace(/\n/g, '<br>'); // 处理换行
        messageItem.appendChild(messageContent);

        // 添加到消息区并滚动到底部
        messagesArea.appendChild(messageItem);
        messagesArea.scrollTop = messagesArea.scrollHeight;

        return messageContent; // 返回内容节点，用于流式更新
    }

    // ========== 8. 纯流式请求函数（终极兼容版：SSE+完整JSON） ==========
    async function callAliBailianApi(userInputText, apiKey) {
        // 前置检查：确保DOM元素存在
        if (!messagesArea) return;

        const aiContentNode = addMessage('ai', ''); // 创建空的AI消息节点
        let fullReply = '';

        // 创建AbortController用于终止请求
        apiAbortController = new AbortController();

        try {
            console.log('开始调用阿里云百炼API（纯流式），输入内容：', userInputText);

            // 阿里云百炼API请求配置（仅流式参数）
            const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
                method: 'POST',
                signal: apiAbortController.signal,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    "model": "qwen-turbo", // 基础版更稳定
                    "input": {
                        "messages": [
                            {
                                "role": "user",
                                "content": userInputText
                            }
                        ]
                    },
                    "parameters": {
                        "stream": true, // 强制仅使用流式
                        "temperature": 0.3, // 降低随机性
                        "top_p": 0.8
                    }
                })
            });

            // 检查响应状态
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`API请求失败 [${response.status}]：${errorData.message || errorData.output?.error_msg || response.statusText}`);
            }

            console.log('API响应成功，开始处理流式数据');

            // ========== 核心修复：兼容SSE流式+完整JSON响应 ==========
            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let buffer = ''; // 用于拼接不完整的响应数据

            while (true) {
                // 如果用户停止生成，终止读取
                if (!isGenerating) {
                    reader.cancel();
                    console.log('用户终止，停止流式读取');
                    break;
                }

                const { done, value } = await reader.read();

                // 流式读取完成
                if (done) {
                    console.log('流式数据读取完成，开始检查是否为完整JSON');
                    // 尝试解析完整JSON（兼容浏览器自动合并响应的情况）
                    try {
                        const fullData = JSON.parse(buffer);
                        if (fullData.output?.text) {
                            fullReply = fullData.output.text;
                            aiContentNode.innerHTML = fullReply.replace(/\n/g, '<br>');
                            messagesArea.scrollTop = messagesArea.scrollHeight;
                            console.log('解析到完整JSON响应，内容：', fullReply);
                        }
                    } catch (e) {
                        console.warn('非完整JSON格式，流式解析无内容：', e);
                    }

                    // 无内容时给出明确提示
                    if (fullReply === '') {
                        aiContentNode.innerHTML = `⚠️ 未获取到AI回复内容
                            <br>1. 检查API Key是否有权限调用qwen-turbo模型
                            <br>2. 确认模型流式返回格式为 data.output.text
                            <br>3. 检查Network面板的Response是否有有效数据`;
                    }
                    break;
                }

                // 解码并拼接到缓冲区
                buffer += decoder.decode(value, { stream: true });

                // 先按SSE标准解析逐段数据
                const events = buffer.split('\n\n');
                // 保留最后一个不完整的事件，下次继续解析
                buffer = events.pop() || '';

                // 遍历解析每个完整的SSE事件
                for (const event of events) {
                    if (!event.trim()) continue;

                    // 提取事件中的data字段（SSE标准格式）
                    let dataStr = '';
                    const lines = event.split('\n');
                    for (const line of lines) {
                        // 匹配data: 开头的行（兼容空格）
                        const dataMatch = line.match(/^data:\s*(.+)$/);
                        if (dataMatch) {
                            dataStr += dataMatch[1];
                        }
                    }

                    // 跳过空数据或结束标记
                    if (!dataStr || dataStr === '[DONE]') {
                        continue;
                    }

                    try {
                        // 解析JSON数据
                        const data = JSON.parse(dataStr);
                        console.log('解析到SSE数据片段：', JSON.stringify(data));

                        // 严格匹配阿里云百炼流式返回格式
                        const content = data.output?.text || '';

                        // 如果有有效内容，更新到页面
                        if (content) {
                            fullReply += content;
                            aiContentNode.innerHTML = fullReply.replace(/\n/g, '<br>');
                            messagesArea.scrollTop = messagesArea.scrollHeight;
                            console.log('新增流式内容片段：', content);
                        } else {
                            console.warn('当前片段无内容，数据结构：', JSON.stringify(data));
                        }
                    } catch (e) {
                        console.error('解析SSE数据失败：', e, '原始数据：', dataStr);
                    }
                }
            }

        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('流式请求异常：', error);
                aiContentNode.innerHTML = `⚠️ 回复生成失败：<br>${error.message}`;
            } else {
                aiContentNode.innerHTML = '🛑 已停止生成回复';
            }
        } finally {
            // 重置状态和按钮
            apiAbortController = null;
            isGenerating = false;
            sendStopBtn.classList.remove('stop-btn');
            sendStopBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
            sendStopBtn.title = '发送';
            updateSendBtnVisibility();
        }
    }

    // ========== 9. 发送/停止AI回复核心逻辑 ==========
    if (sendStopBtn) {
        console.log('绑定发送/停止按钮点击事件');
        sendStopBtn.addEventListener('click', () => {
            console.log('发送/停止按钮被点击，当前状态：isGenerating=', isGenerating);
            if (isGenerating) {
                stopAIResponse();
            } else {
                sendUserMessage();
            }
        });
    } else {
        console.error('sendStopBtn DOM元素未找到！请检查HTML中ID是否为sendStopBtn');
    }

    // 发送用户消息（整合Key检查+逻辑校验）
    function sendUserMessage() {
        // 前置检查：核心DOM元素必须存在
        if (!userInput || !messagesArea || !welcomeArea) {
            console.error('核心DOM元素缺失！');
            return;
        }

        const userText = userInput.value.trim();

        // 无文字且无图片时不发送
        if (!userText && !hasImage) {
            alert('请输入问题后再发送～');
            return;
        }

        // 检查API Key是否配置
        const apiKey = getAliApiKey();
        if (!apiKey) {
            alert('请先设置阿里云百炼API Key！');
            showApiKeyModal(); // 弹窗输入Key
            return;
        }

        console.log('准备发送用户消息：', userText);

        // 隐藏欢迎区，显示聊天区
        welcomeArea.classList.add('hidden');
        messagesArea.classList.remove('hidden');

        // 添加用户消息到页面
        addMessage('user', userText);

        // 处理上传的图片（模拟显示）
        if (hasImage) {
            const imageUrl = imageUpload.files[0] ? URL.createObjectURL(imageUpload.files[0]) : '';
            if (imageUrl) {
                const imageHtml = `<img src="${imageUrl}" alt="上传的图片" style="max-width: 200px; border-radius: 8px; margin-top: 8px;">`;
                addMessage('user', imageHtml);
            }
        }

        // 重置输入框和图片预览
        userInput.value = '';
        autoResizeTextarea();
        removeImagePreview();

        // 切换按钮为"停止"状态
        sendStopBtn.classList.remove('hidden');
        sendStopBtn.classList.add('stop-btn');
        sendStopBtn.innerHTML = '<i class="fas fa-stop"></i>';
        sendStopBtn.title = '停止生成';
        isGenerating = true;

        // 显示"思考中..."提示
        thinkingMessage = addMessage('ai', '🤔 思考中...');

        // 延迟移除思考中提示并调用API（提升体验）
        setTimeout(() => {
            if (thinkingMessage && thinkingMessage.parentElement) {
                thinkingMessage.parentElement.remove();
                thinkingMessage = null;
            }
            console.log('开始调用callAliBailianApi函数（纯流式）');
            callAliBailianApi(userText, apiKey);
        }, 800);
    }

    // 停止AI生成回复
    function stopAIResponse() {
        console.log('执行停止AI生成逻辑');
        // 终止API请求
        if (apiAbortController) {
            apiAbortController.abort();
            apiAbortController = null;
        }
        // 移除思考中消息
        if (thinkingMessage && thinkingMessage.parentElement) {
            thinkingMessage.parentElement.remove();
            thinkingMessage = null;
        }
        // 重置按钮状态
        sendStopBtn.classList.remove('stop-btn');
        sendStopBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
        sendStopBtn.title = '发送';
        isGenerating = false;
        updateSendBtnVisibility();
    }

    // ========== 10. 图片上传 & 预览逻辑 ==========
    if (uploadImageBtn && imageUpload) {
        uploadImageBtn.addEventListener('click', () => {
            imageUpload.click();
        });

        imageUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file || !file.type.startsWith('image/')) {
                alert('请选择有效的图片文件！');
                return;
            }

            removeImagePreview(); // 清空原有预览

            const previewImg = document.createElement('img');
            previewImg.className = 'preview-img';
            previewImg.src = URL.createObjectURL(file);
            previewImg.alt = '图片预览';

            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-preview';
            removeBtn.innerHTML = '&times;';
            removeBtn.addEventListener('click', removeImagePreview);

            // 预览样式优化
            previewImg.style.maxWidth = '80px';
            previewImg.style.maxHeight = '80px';
            previewImg.style.objectFit = 'cover';
            previewImg.style.borderRadius = '8px';
            removeBtn.style.position = 'absolute';
            removeBtn.style.top = '-8px';
            removeBtn.style.right = '-8px';
            removeBtn.style.width = '20px';
            removeBtn.style.height = '20px';
            removeBtn.style.border = 'none';
            removeBtn.style.borderRadius = '50%';
            removeBtn.style.backgroundColor = '#ef4444';
            removeBtn.style.color = 'white';
            removeBtn.style.cursor = 'pointer';
            removeBtn.style.display = 'flex';
            removeBtn.style.alignItems = 'center';
            removeBtn.style.justifyContent = 'center';

            imagePreviewContainer.appendChild(previewImg);
            imagePreviewContainer.appendChild(removeBtn);
            imagePreviewContainer.classList.remove('hidden');

            hasImage = true;
            updateSendBtnVisibility();
        });
    } else {
        console.warn('图片上传相关DOM元素未找到！');
    }

    // 移除图片预览
    function removeImagePreview() {
        if (!imagePreviewContainer || !imageUpload) return;
        const previewImg = imagePreviewContainer.querySelector('img');
        if (previewImg) URL.revokeObjectURL(previewImg.src);
        imagePreviewContainer.innerHTML = '';
        imagePreviewContainer.classList.add('hidden');
        imageUpload.value = '';
        hasImage = false;
        updateSendBtnVisibility();
    }

    // ========== 11. 深浅色主题切换 ==========
    const htmlElement = document.documentElement;
    function initTheme() {
        const savedTheme = localStorage.getItem('chat-theme') ||
            (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        htmlElement.setAttribute('data-theme', savedTheme);
        updateThemeIcon();
    }

    function updateThemeIcon() {
        if (!themeToggleBottom) return;
        const currentTheme = htmlElement.getAttribute('data-theme') || 'light';
        themeToggleBottom.innerHTML = currentTheme === 'light'
            ? '<i class="fas fa-moon"></i>'
            : '<i class="fas fa-sun"></i>';
    }

    function bindThemeToggle() {
        if (!themeToggleBottom) {
            console.error('themeToggleBottom DOM元素未找到！');
            return;
        }
        themeToggleBottom.addEventListener('click', () => {
            const currentTheme = htmlElement.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            htmlElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('chat-theme', newTheme);
            updateThemeIcon();
        });

        // 双击主题按钮快速设置API Key
        themeToggleBottom.addEventListener('dblclick', showApiKeyModal);
    }

    // ========== 12. 清除全部对话 ==========
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', () => {
            if (!confirm('确定要清除所有对话记录吗？')) return;

            stopAIResponse();
            messagesArea.innerHTML = '';
            messagesArea.classList.add('hidden');
            welcomeArea.classList.remove('hidden');

            userInput.value = '';
            autoResizeTextarea();
            removeImagePreview();

            sendStopBtn.classList.add('hidden');
            isGenerating = false;
            hasImage = false;
        });
    } else {
        console.warn('clearAllBtn DOM元素未找到！');
    }

    // ========== 13. 推荐卡片点击逻辑 ==========
    if (suggestionCards.length > 0) {
        suggestionCards.forEach(card => {
            card.addEventListener('click', () => {
                if (isGenerating) return;
                const cardText = card.getAttribute('data-prompt') || card.querySelector('.card-text').textContent.trim();
                if (!cardText) return;

                userInput.value = cardText;
                autoResizeTextarea();
                updateSendBtnVisibility();

                setTimeout(() => {
                    sendStopBtn.click();
                }, 100);
            });
        });
    } else {
        console.warn('未找到推荐卡片元素！');
    }

    // ========== 14. 页面卸载清理 ==========
    window.addEventListener('beforeunload', () => {
        // 终止未完成的API请求
        if (apiAbortController) {
            apiAbortController.abort();
        }
        // 释放图片URL，避免内存泄漏
        const previewImg = imagePreviewContainer?.querySelector('img');
        if (previewImg) URL.revokeObjectURL(previewImg.src);
    });

    // ========== 初始化 ==========
    console.log('开始初始化页面...');
    initTheme();
    bindThemeToggle();
    updateSendBtnVisibility();
    console.log('页面初始化完成！');
    console.log('当前API Key状态：', getAliApiKey() ? '已配置' : '未配置');
});