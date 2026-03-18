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
    let isGenerating = false; // AI是否正在生成回复
    let hasImage = false;     // 是否上传了图片

    // ========== 3. 发送按钮显示/隐藏逻辑 ==========
    function updateSendBtnVisibility() {
        const hasText = userInput.value.trim() !== '';
        // 有文字内容 或 有图片时，显示发送按钮
        sendStopBtn.classList.toggle('hidden', !(hasText || hasImage));
    }

    // 监听输入框内容变化，实时更新发送按钮状态
    userInput.addEventListener('input', updateSendBtnVisibility);

    // ========== 4. 键盘事件：Enter发送 / Shift+Enter换行 ==========
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            // 未按Shift：阻止换行，触发发送
            if (!e.shiftKey) {
                e.preventDefault();
                sendStopBtn.click();
            }
            // 按Shift：保持默认换行行为
        }
    });

    // ========== 5. 发送/停止AI回复核心逻辑 ==========
    sendStopBtn.addEventListener('click', () => {
        if (isGenerating) {
            // 停止AI生成
            stopAIResponse();
        } else {
            // 发送用户消息
            sendUserMessage();
        }
    });

    // 发送用户消息
    function sendUserMessage() {
        const userText = userInput.value.trim();
        // 无文字且无图片时，不执行发送
        if (!userText && !hasImage) return;

        // 隐藏欢迎区，显示聊天消息区
        welcomeArea.classList.add('hidden');
        messagesArea.classList.remove('hidden');

        // 添加用户消息到聊天区
        addMessage('user', userText);

        // 清空输入框 + 隐藏发送按钮 + 移除图片预览
        userInput.value = '';
        sendStopBtn.classList.add('hidden');
        removeImagePreview();

        // 切换为停止按钮状态
        sendStopBtn.classList.add('stop-btn');
        sendStopBtn.innerHTML = '<i class="fas fa-stop"></i>';
        sendStopBtn.title = '停止生成';
        isGenerating = true;

        // 模拟AI回复（实际项目替换为后端接口调用）
        simulateAIReply();
    }

    // 停止AI生成回复
    function stopAIResponse() {
        sendStopBtn.classList.remove('stop-btn');
        sendStopBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
        sendStopBtn.title = '发送';
        isGenerating = false;
        console.log('AI生成已停止');
    }

    // 模拟AI打字机效果回复（示例）
    function simulateAIReply() {
        const aiReplyText = '这是AI模拟生成的回复内容，实际项目中请替换为真实的后端接口调用。你可以在这里对接OpenAI/讯飞等大模型API。';
        let currentIndex = 0;

        // 创建AI消息容器
        const aiMessageElement = addMessage('ai', '');

        // 打字机效果定时器
        const typingTimer = setInterval(() => {
            // 如果已停止生成，清除定时器
            if (!isGenerating) {
                clearInterval(typingTimer);
                return;
            }

            // 逐字填充回复内容
            aiMessageElement.textContent += aiReplyText[currentIndex];
            currentIndex++;

            // 回复完成后重置按钮状态
            if (currentIndex >= aiReplyText.length) {
                clearInterval(typingTimer);
                sendStopBtn.classList.remove('stop-btn');
                sendStopBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
                sendStopBtn.title = '发送';
                isGenerating = false;
            }

            // 滚动到最新消息
            messagesArea.scrollTop = messagesArea.scrollHeight;
        }, 50); // 打字速度（毫秒/字）
    }

    // ========== 6. 聊天消息渲染 ==========
    function addMessage(role, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${role}-message`;

        // 消息气泡样式
        messageDiv.style.margin = '16px 0';
        messageDiv.style.padding = '12px 20px';
        messageDiv.style.borderRadius = '16px';
        messageDiv.style.maxWidth = '70%';
        messageDiv.style.wordWrap = 'break-word';

        // 区分用户/AI消息样式
        if (role === 'user') {
            messageDiv.style.backgroundColor = 'var(--message-user-bg)';
            messageDiv.style.color = 'var(--message-user-text)';
            messageDiv.style.marginLeft = 'auto';
        } else {
            messageDiv.style.backgroundColor = 'var(--message-ai-bg)';
            messageDiv.style.color = 'var(--message-ai-text)';
            messageDiv.style.marginRight = 'auto';
        }

        messageDiv.textContent = content;
        messagesArea.appendChild(messageDiv);

        // 滚动到最新消息
        messagesArea.scrollTop = messagesArea.scrollHeight;

        return messageDiv;
    }

    // ========== 7. 图片上传 & 预览逻辑 ==========
    // 点击上传按钮触发文件选择
    uploadImageBtn.addEventListener('click', () => {
        imageUpload.click();
    });

    // 选择图片后生成预览
    imageUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // 创建预览图片元素
        const previewImg = document.createElement('img');
        previewImg.className = 'preview-img';
        previewImg.src = URL.createObjectURL(file);
        previewImg.alt = '图片预览';

        // 创建删除预览按钮
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-preview';
        removeBtn.innerHTML = '&times;';
        removeBtn.addEventListener('click', removeImagePreview);

        // 渲染预览区域
        imagePreviewContainer.innerHTML = '';
        imagePreviewContainer.appendChild(previewImg);
        imagePreviewContainer.appendChild(removeBtn);
        imagePreviewContainer.classList.remove('hidden');

        hasImage = true;
        updateSendBtnVisibility(); // 更新发送按钮状态
    });

    // 移除图片预览
    function removeImagePreview() {
        imagePreviewContainer.innerHTML = '';
        imagePreviewContainer.classList.add('hidden');
        imageUpload.value = ''; // 清空文件选择器
        hasImage = false;
        updateSendBtnVisibility();
    }

    // ========== 8. 深浅色主题切换 ==========
    // 初始化主题（优先读取本地存储）
    const savedTheme = localStorage.getItem('chat-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon();

    // 切换主题按钮点击事件
    themeToggleBottom.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        // 更新主题属性 + 本地存储
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('chat-theme', newTheme);

        // 更新主题图标
        updateThemeIcon();
    });

    // 更新主题切换图标（太阳/月亮）
    function updateThemeIcon() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        if (currentTheme === 'light') {
            themeToggleBottom.innerHTML = '<i class="fas fa-moon"></i>';
        } else {
            themeToggleBottom.innerHTML = '<i class="fas fa-sun"></i>';
        }
    }

    // ========== 9. 清除全部对话 ==========
    clearAllBtn.addEventListener('click', () => {
        // 清空消息区 + 隐藏消息区
        messagesArea.innerHTML = '';
        messagesArea.classList.add('hidden');

        // 显示欢迎区
        welcomeArea.classList.remove('hidden');

        // 重置输入框 + 图片预览
        userInput.value = '';
        removeImagePreview();

        // 重置发送按钮状态
        sendStopBtn.classList.add('hidden');
        sendStopBtn.classList.remove('stop-btn');
        sendStopBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
        sendStopBtn.title = '发送';
        isGenerating = false;
    });

    // ========== 10. 推荐卡片点击逻辑 ==========
    suggestionCards.forEach(card => {
        card.addEventListener('click', () => {
            const cardText = card.querySelector('.card-text').textContent.trim();
            // 填充到输入框 + 显示发送按钮 + 聚焦输入框
            userInput.value = cardText;
            updateSendBtnVisibility();
            userInput.focus();
        });
    });
});