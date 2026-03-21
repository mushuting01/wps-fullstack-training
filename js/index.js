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
    let isGenerating = false;
    let hasImage = false;
    let thinkingMessage = null;
    let apiAbortController = null;
    let currentImageFile = null;
    let currentImagePreviewUrl = null;

    // ========== 3. API Key 本地存储 ==========
    function getAliApiKey() {
        return localStorage.getItem('LINGXI_API_KEY') || '';
    }

    function saveAliApiKey(key) {
        if (key && key.trim()) {
            localStorage.setItem('LINGXI_API_KEY', key.trim());
            alert('✅ API Key 保存成功！');
        } else {
            localStorage.removeItem('LINGXI_API_KEY');
            alert('API Key 已清空');
        }
    }

    function showApiKeyModal() {
        const currentKey = getAliApiKey();
        const keyInput = prompt('请输入阿里云百炼API Key（从百炼控制台获取）：', currentKey || '');
        if (keyInput !== null) {
            saveAliApiKey(keyInput);
        }
    }

    // ========== 4. 输入框自动调整高度 ==========
    function autoResizeTextarea() {
        if (!userInput) return;
        userInput.style.height = 'auto';
        const minHeight = 40;
        const maxHeight = 120;
        const scrollHeight = Math.min(Math.max(userInput.scrollHeight, minHeight), maxHeight);
        userInput.style.height = `${scrollHeight}px`;
    }

    // ========== 5. 发送按钮显示/隐藏 ==========
    function updateSendBtnVisibility() {
        if (!sendStopBtn || !userInput) return;
        const hasText = userInput.value.trim() !== '';
        sendStopBtn.classList.toggle('hidden', !(hasText || hasImage) && !isGenerating);
    }

    // ========== 6. 键盘事件 ==========
    if (userInput) {
        userInput.addEventListener('input', () => {
            autoResizeTextarea();
            updateSendBtnVisibility();
        });

        userInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (sendStopBtn && !sendStopBtn.classList.contains('hidden')) {
                    sendStopBtn.click();
                }
            } else if (e.key === 'Enter' && e.shiftKey) {
                setTimeout(autoResizeTextarea, 0);
            }
        });
        autoResizeTextarea();
    }

    // ========== 7. 代码高亮核心函数 ==========
    function highlightCode(code, language) {
        if (!code) return code;

        let highlighted = code;

        // 字符串高亮
        highlighted = highlighted.replace(/(".*?"|'.*?'|`.*?`)/g, '<span style="color: #ce9178;">$1</span>');

        // 注释高亮
        highlighted = highlighted.replace(/(\/\/.*$|\/\*[\s\S]*?\*\/)/gm, '<span style="color: #6a9955;">$1</span>');

        // 数字高亮
        highlighted = highlighted.replace(/\b(\d+)\b/g, '<span style="color: #b5cea8;">$1</span>');

        // 关键词高亮
        const keywords = ['function', 'const', 'let', 'var', 'if', 'else', 'for', 'while', 'return', 'class', 'extends', 'super', 'this', 'new', 'try', 'catch', 'finally', 'throw', 'import', 'export', 'default', 'from', 'async', 'await', 'def', 'print', 'lambda', 'True', 'False', 'None'];

        keywords.forEach(keyword => {
            const regex = new RegExp(`\\b${keyword}\\b`, 'g');
            highlighted = highlighted.replace(regex, `<span style="color: #569cd6;">${keyword}</span>`);
        });

        // 函数名高亮
        highlighted = highlighted.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g, '<span style="color: #dcdcaa;">$1</span>(');

        return highlighted;
    }

    // 渲染带代码块的内容
    function renderContentWithCodeBlocks(content) {
        if (!content) return '';

        let html = '';
        let lastIndex = 0;
        const codeBlockRegex = /(`{3,})(\w+)?\n([\s\S]*?)\1/g;
        let match;

        let tempContent = content;

        while ((match = codeBlockRegex.exec(tempContent)) !== null) {
            const beforeText = tempContent.slice(lastIndex, match.index);
            html += processTextWithImages(beforeText);
            lastIndex = match.index + match[0].length;

            const lang = match[2] || 'javascript';
            const code = match[3].trim();
            const highlightedCode = highlightCode(code, lang);

            html += `
                <div class="code-block-wrapper" style="margin: 12px 0; border-radius: 8px; overflow: hidden; background: #1e1e1e; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
                    <div style="padding: 8px 12px; background: #2d2d2d; font-size: 12px; color: #9cdcfe; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #3d3d3d;">
                        <span style="font-family: monospace;">${lang}</span>
                        <button class="copy-btn" data-code="${encodeURIComponent(code)}" style="background: #3d3d3d; border: none; color: #e0e0e0; cursor: pointer; padding: 4px 12px; border-radius: 4px; font-size: 11px; transition: all 0.2s;">
                            📋 复制
                        </button>
                    </div>
                    <pre style="margin: 0; padding: 16px; overflow-x: auto; background: #1e1e1e; line-height: 1.5;"><code style="font-family: 'Consolas', 'Monaco', 'Courier New', monospace; font-size: 13px; color: #d4d4d4;">${highlightedCode}</code></pre>
                </div>
            `;
        }

        if (lastIndex < tempContent.length) {
            html += processTextWithImages(tempContent.slice(lastIndex));
        }

        return html;
    }

    // 处理包含图片标签的文本
    function processTextWithImages(text) {
        if (!text) return '';

        const imgRegex = /<img[^>]*src="([^"]*)"[^>]*>/g;
        let hasImg = imgRegex.test(text);
        imgRegex.lastIndex = 0;

        if (hasImg) {
            return text;
        } else {
            return text.replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;')
                .replace(/\n/g, '<br>');
        }
    }

    // ========== 8. 添加消息到界面（修改AI头像为WPS灵犀官方头像） ==========
    function addMessage(role, content, isHtml = false) {
        if (!messagesArea) return null;

        const messageItem = document.createElement('div');
        messageItem.className = `message-item ${role}-message`;

        if (role === 'ai') {
            const avatar = document.createElement('div');
            avatar.className = 'ai-avatar';
            // 恢复WPS灵犀AI官方头像
            avatar.innerHTML = `
                <img src="https://p9-flow-imagex-sign.byteimg.com/tos-cn-i-a9rns2rl98/2cafffeb3ede4333af5504305f97e7e4.png~tplv-a9rns2rl98-image.png?lk3s=8e244e95&rcl=20260320133654931B4482DC8BE706497D&rrcfp=dafada99&x-expires=2090209015&x-signature=WrzseSZxpAruBgPttKU%2FfvrDDSk%3D" 
                     alt="灵犀AI" 
                     style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover;">
            `;
            messageItem.appendChild(avatar);
        } else if (role === 'user') {
            const userAvatar = document.createElement('div');
            userAvatar.className = 'user-avatar';
            userAvatar.innerHTML = '<div style="width: 36px; height: 36px; border-radius: 50%; background: #3b82f6; display: flex; align-items: center; justify-content: center; color: white;"><i class="fas fa-user"></i></div>';
            messageItem.appendChild(userAvatar);
        }

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';

        if (isHtml) {
            messageContent.innerHTML = content;
        } else {
            messageContent.innerHTML = renderContentWithCodeBlocks(content);
        }

        messageItem.appendChild(messageContent);
        messagesArea.appendChild(messageItem);
        messagesArea.scrollTop = messagesArea.scrollHeight;

        return messageContent;
    }

    // ========== 9. 流式API调用 ==========
    async function callAliBailianApi(userInputText, apiKey, streamingContentNode, imageFile = null) {
        let fullReply = '';

        apiAbortController = new AbortController();

        try {
            let messages = [];

            if (imageFile) {
                const base64Image = await fileToBase64(imageFile);
                messages = [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'image_url',
                                image_url: {
                                    url: base64Image
                                }
                            },
                            {
                                type: 'text',
                                text: userInputText || '请描述这张图片的内容'
                            }
                        ]
                    }
                ];
            } else {
                messages = [
                    {
                        role: 'user',
                        content: userInputText
                    }
                ];
            }

            console.log('开始调用阿里云百炼API', imageFile ? '(包含图片)' : '(纯文本)');

            const response = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
                method: 'POST',
                signal: apiAbortController.signal,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: imageFile ? 'qwen-vl-plus' : 'qwen-turbo',
                    messages: messages,
                    stream: true,
                    temperature: 0.7,
                    max_tokens: 2000
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('API响应错误:', response.status, errorText);
                throw new Error(`API请求失败 [${response.status}]`);
            }

            console.log('API响应成功，开始处理流式数据');
            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let buffer = '';

            while (isGenerating) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    const trimmedLine = line.trim();
                    if (!trimmedLine || !trimmedLine.startsWith('data: ')) continue;

                    const dataStr = trimmedLine.slice(6);
                    if (dataStr === '[DONE]') continue;

                    try {
                        const data = JSON.parse(dataStr);
                        const delta = data.choices?.[0]?.delta?.content;

                        if (delta) {
                            fullReply += delta;

                            if (streamingContentNode && isGenerating) {
                                streamingContentNode.innerHTML = renderContentWithCodeBlocks(fullReply);
                                messagesArea.scrollTop = messagesArea.scrollHeight;
                            }
                        }
                    } catch (e) {
                        console.warn('解析JSON失败:', dataStr);
                    }
                }
            }

            if (streamingContentNode) {
                if (fullReply === '') {
                    streamingContentNode.innerHTML = '⚠️ 未获取到回复，请检查：<br>1. API Key 是否有效<br>2. 账户是否有余额<br>3. 模型权限是否开通';
                } else {
                    streamingContentNode.innerHTML = renderContentWithCodeBlocks(fullReply);
                }
                messagesArea.scrollTop = messagesArea.scrollHeight;
            }

        } catch (error) {
            console.error('流式请求异常:', error);
            if (streamingContentNode && error.name !== 'AbortError') {
                streamingContentNode.innerHTML = `❌ 请求失败: ${error.message}<br>请检查网络或API配置`;
            } else if (streamingContentNode && error.name === 'AbortError') {
                streamingContentNode.innerHTML = '🛑 已停止生成';
            }
        } finally {
            apiAbortController = null;
        }
    }

    function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
        });
    }

    // ========== 10. 发送消息 ==========
    function sendUserMessage() {
        if (!userInput || !messagesArea || !welcomeArea) return;

        const userText = userInput.value.trim();
        if (!userText && !hasImage) {
            alert('请输入问题或上传图片后再发送～');
            return;
        }

        const apiKey = getAliApiKey();
        if (!apiKey) {
            alert('请先设置阿里云百炼API Key！\n双击右下角主题按钮进行设置');
            showApiKeyModal();
            return;
        }

        console.log('准备发送消息:', userText, hasImage ? '(包含图片)' : '');

        welcomeArea.classList.add('hidden');
        messagesArea.classList.remove('hidden');

        let userMessageHtml = '';

        if (userText) {
            userMessageHtml += escapeHtml(userText);
        }

        if (hasImage && currentImageFile && currentImagePreviewUrl) {
            userMessageHtml += `<br><img src="${currentImagePreviewUrl}" style="max-width: 250px; max-height: 250px; border-radius: 12px; margin-top: 8px; border: 2px solid #3b82f6;">`;
        }

        addMessage('user', userMessageHtml, true);

        userInput.value = '';
        autoResizeTextarea();

        const imageFileToSend = hasImage ? currentImageFile : null;

        removeImagePreview();

        sendStopBtn.classList.remove('hidden');
        sendStopBtn.classList.add('stop-btn');
        sendStopBtn.innerHTML = '<i class="fas fa-stop"></i>';
        isGenerating = true;

        const thinkingNode = addMessage('ai', '🤔 思考中...', false);
        thinkingMessage = thinkingNode;

        setTimeout(async () => {
            if (thinkingNode && thinkingNode.parentElement) {
                thinkingNode.parentElement.remove();
            }

            const streamingNode = addMessage('ai', '', false);
            if (streamingNode) {
                await callAliBailianApi(userText, apiKey, streamingNode, imageFileToSend);
            }

            isGenerating = false;
            sendStopBtn.classList.remove('stop-btn');
            sendStopBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
            updateSendBtnVisibility();
        }, 100);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function stopAIResponse() {
        console.log('停止AI生成');
        isGenerating = false;
        if (apiAbortController) {
            apiAbortController.abort();
            apiAbortController = null;
        }
        if (thinkingMessage && thinkingMessage.parentElement) {
            thinkingMessage.parentElement.remove();
            thinkingMessage = null;
        }
        sendStopBtn.classList.remove('stop-btn');
        sendStopBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
        updateSendBtnVisibility();
    }

    if (sendStopBtn) {
        sendStopBtn.addEventListener('click', () => {
            if (isGenerating) {
                stopAIResponse();
            } else {
                sendUserMessage();
            }
        });
    }

    // ========== 11. 图片上传 ==========
    if (uploadImageBtn && imageUpload) {
        uploadImageBtn.addEventListener('click', () => imageUpload.click());

        imageUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            if (!file.type.startsWith('image/')) {
                alert('请选择有效的图片文件（支持 jpg、png、gif、webp 等格式）');
                return;
            }

            if (file.size > 10 * 1024 * 1024) {
                alert('图片大小不能超过10MB');
                return;
            }

            currentImageFile = file;
            hasImage = true;

            if (currentImagePreviewUrl) {
                URL.revokeObjectURL(currentImagePreviewUrl);
            }
            currentImagePreviewUrl = URL.createObjectURL(file);

            imagePreviewContainer.innerHTML = '';
            imagePreviewContainer.classList.remove('hidden');

            const previewWrapper = document.createElement('div');
            previewWrapper.style.position = 'relative';
            previewWrapper.style.display = 'inline-block';
            previewWrapper.style.marginRight = '12px';

            const previewImg = document.createElement('img');
            previewImg.src = currentImagePreviewUrl;
            previewImg.style.width = '80px';
            previewImg.style.height = '80px';
            previewImg.style.objectFit = 'cover';
            previewImg.style.borderRadius = '8px';
            previewImg.style.border = '2px solid #3b82f6';
            previewImg.style.padding = '2px';

            const removeBtn = document.createElement('button');
            removeBtn.innerHTML = '×';
            removeBtn.style.position = 'absolute';
            removeBtn.style.top = '-8px';
            removeBtn.style.right = '-8px';
            removeBtn.style.width = '24px';
            removeBtn.style.height = '24px';
            removeBtn.style.borderRadius = '50%';
            removeBtn.style.backgroundColor = '#ef4444';
            removeBtn.style.color = 'white';
            removeBtn.style.border = 'none';
            removeBtn.style.cursor = 'pointer';
            removeBtn.style.fontSize = '18px';
            removeBtn.style.display = 'flex';
            removeBtn.style.alignItems = 'center';
            removeBtn.style.justifyContent = 'center';
            removeBtn.style.fontWeight = 'bold';
            removeBtn.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';

            removeBtn.onclick = (e) => {
                e.stopPropagation();
                removeImagePreview();
            };

            previewWrapper.appendChild(previewImg);
            previewWrapper.appendChild(removeBtn);
            imagePreviewContainer.appendChild(previewWrapper);

            const infoSpan = document.createElement('span');
            infoSpan.style.fontSize = '12px';
            infoSpan.style.color = 'var(--text-secondary)';
            infoSpan.style.marginLeft = '8px';
            infoSpan.textContent = `${file.name} (${(file.size / 1024).toFixed(1)}KB)`;
            imagePreviewContainer.appendChild(infoSpan);

            updateSendBtnVisibility();
        });
    }

    function removeImagePreview() {
        if (!imagePreviewContainer) return;
        imagePreviewContainer.innerHTML = '';
        imagePreviewContainer.classList.add('hidden');
        if (imageUpload) imageUpload.value = '';
        if (currentImagePreviewUrl) {
            URL.revokeObjectURL(currentImagePreviewUrl);
            currentImagePreviewUrl = null;
        }
        hasImage = false;
        currentImageFile = null;
        updateSendBtnVisibility();
    }

    // ========== 12. 主题切换 ==========
    const htmlElement = document.documentElement;
    function initTheme() {
        const savedTheme = localStorage.getItem('chat-theme') || 'light';
        htmlElement.setAttribute('data-theme', savedTheme);
        if (themeToggleBottom) {
            themeToggleBottom.innerHTML = savedTheme === 'light' ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
        }
    }

    if (themeToggleBottom) {
        themeToggleBottom.addEventListener('click', () => {
            const current = htmlElement.getAttribute('data-theme') || 'light';
            const next = current === 'light' ? 'dark' : 'light';
            htmlElement.setAttribute('data-theme', next);
            localStorage.setItem('chat-theme', next);
            themeToggleBottom.innerHTML = next === 'light' ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
        });
        themeToggleBottom.addEventListener('dblclick', showApiKeyModal);
    }

    // ========== 13. 清除对话 ==========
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
            updateSendBtnVisibility();
        });
    }

    // ========== 14. 推荐卡片 ==========
    suggestionCards.forEach(card => {
        card.addEventListener('click', () => {
            if (isGenerating) return;
            const prompt = card.getAttribute('data-prompt') || card.textContent.trim();
            userInput.value = prompt;
            autoResizeTextarea();
            updateSendBtnVisibility();
            setTimeout(() => {
                if (sendStopBtn && !sendStopBtn.classList.contains('hidden')) {
                    sendStopBtn.click();
                }
            }, 100);
        });
    });

    // ========== 15. 复制按钮 ==========
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.copy-btn');
        if (!btn) return;
        const code = decodeURIComponent(btn.dataset.code);
        navigator.clipboard.writeText(code).then(() => {
            const originalText = btn.textContent;
            btn.textContent = '✓ 已复制';
            btn.style.background = '#4caf50';
            setTimeout(() => {
                btn.textContent = originalText;
                btn.style.background = '#3d3d3d';
            }, 2000);
        }).catch(err => {
            console.error('复制失败:', err);
            alert('复制失败，请手动复制');
        });
    });

    // ========== 初始化 ==========
    initTheme();
    updateSendBtnVisibility();
    console.log('初始化完成，API Key状态:', getAliApiKey() ? '已配置' : '未配置');
});