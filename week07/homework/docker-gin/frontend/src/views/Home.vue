<template>
  <div class="home">
    <el-card class="welcome-card">
      <template #header>
        <span>欢迎回来，{{ userStore.userInfo?.username }}！</span>
      </template>
      <div class="stats">
        <el-statistic title="我的单词数" :value="stats.wordCount">
          <template #prefix>
            <el-icon><Document /></el-icon>
          </template>
        </el-statistic>
      </div>
    </el-card>

    <el-row :gutter="20" class="quick-actions">
      <el-col :span="8">
        <el-card shadow="hover" @click="$router.push('/words/add')">
          <div class="action-item">
            <el-icon size="48" color="#409eff"><Plus /></el-icon>
            <p>添加单词</p>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" @click="$router.push('/ai')">
          <div class="action-item">
            <el-icon size="48" color="#67c23a"><MagicStick /></el-icon>
            <p>AI 助手</p>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" @click="$router.push('/words')">
          <div class="action-item">
            <el-icon size="48" color="#e6a23c"><Reading /></el-icon>
            <p>学习单词</p>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Document, Plus, MagicStick, Reading } from '@element-plus/icons-vue'
import { useUserStore } from '../stores/user'
import { wordAPI } from '../utils/api'

const userStore = useUserStore()
const stats = ref({
  wordCount: 0
})

onMounted(async () => {
  try {
    const res = await wordAPI.getWords()
    stats.value.wordCount = res.data.total || 0
  } catch (error) {
    console.error('获取单词数失败', error)
  }
})
</script>

<style scoped>
.home {
  max-width: 1200px;
}

.welcome-card {
  margin-bottom: 20px;
}

.stats {
  display: flex;
  justify-content: center;
  padding: 20px;
}

.quick-actions {
  margin-top: 20px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  cursor: pointer;
}

.action-item p {
  margin-top: 10px;
  font-size: 16px;
  color: #606266;
}
</style>
