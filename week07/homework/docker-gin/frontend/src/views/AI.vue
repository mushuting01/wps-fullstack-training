<template>
  <div class="ai-container">
    <el-card>
      <template #header>
        <div class="header-content">
          <span>AI 单词助手</span>
          <el-select v-model="selectedProvider" placeholder="选择模型" size="default" class="model-select">
            <el-option label="通义千问 (Qwen)" value="qwen" />
            <el-option label="DeepSeek (阿里云)" value="deepseek" />
          </el-select>
        </div>
      </template>

      <el-input
        v-model="word"
        placeholder="输入英文单词，点击智能查询"
        size="large"
        class="word-input"
        @keyup.enter="handleSmartLookup"
      >
        <template #append>
          <el-button @click="handleSmartLookup" :loading="loading">智能查询</el-button>
        </template>
      </el-input>

      <p v-if="lookupHint" class="hint">{{ lookupHint }}</p>

      <div v-if="lastResult" class="result-block">
        <el-descriptions border :column="1" title="查询结果（JSON 展示）">
          <el-descriptions-item label="单词">{{ lastResult.word }}</el-descriptions-item>
          <el-descriptions-item label="释义">{{ lastResult.definition }}</el-descriptions-item>
          <el-descriptions-item label="例句 1">{{ lastResult.examples[0] }}</el-descriptions-item>
          <el-descriptions-item label="例句 2">{{ lastResult.examples[1] }}</el-descriptions-item>
          <el-descriptions-item label="例句 3">{{ lastResult.examples[2] }}</el-descriptions-item>
          <el-descriptions-item label="记忆技巧">{{ lastResult.memory_tip || '—' }}</el-descriptions-item>
          <el-descriptions-item label="AI 来源">{{ lastResult.ai_provider }}</el-descriptions-item>
        </el-descriptions>

        <div class="save-row">
          <el-button
            type="primary"
            :disabled="!lastResult || lastResult.from_database"
            :loading="saveLoading"
            @click="handleSave"
          >
            保存到单词本
          </el-button>
          <span v-if="lastResult.from_database" class="muted">该词已在单词本中，无需再次保存</span>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { wordAPI } from '../utils/api'

const word = ref('')
const selectedProvider = ref('qwen')
const loading = ref(false)
const saveLoading = ref(false)
const lastResult = ref(null)

const lookupHint = computed(() => {
  if (!lastResult.value) return ''
  if (lastResult.value.from_database) {
    return '数据来自单词本（未再次调用大模型）。'
  }
  if (lastResult.value.wordbook_skipped) {
    return '单词本未能校验（多为数据库缺 word_fp 等列）；以下为模型生成。保存若失败请在 MySQL 执行 docs/upgrade_word_fp.sql 后重试。'
  }
  return '数据由大模型生成，尚未写入数据库；满意后可点击「保存到单词本」。'
})

const handleSmartLookup = async () => {
  const w = word.value.trim()
  if (!w) {
    ElMessage.warning('请输入单词')
    return
  }
  loading.value = true
  lastResult.value = null
  try {
    const res = await wordAPI.smartLookup(w, selectedProvider.value)
    const d = res.data
    const raw = d.examples || []
    const examples = [...raw]
    while (examples.length < 3) examples.push('')
    if (examples.length > 3) examples.length = 3
    if (raw.length !== 3) {
      ElMessage.warning('模型返回例句不足 3 条，已用空位补齐。')
    }
    lastResult.value = {
      word: d.word,
      definition: d.definition,
      examples,
      memory_tip: d.memory_tip || '',
      ai_provider: d.ai_provider,
      from_database: !!d.from_database,
      wordbook_skipped: !!d.wordbook_skipped
    }
  } catch (e) {
    ElMessage.error(e.message || '查询失败')
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  const r = lastResult.value
  if (!r || r.from_database) return
  saveLoading.value = true
  try {
    await wordAPI.createWord({
      word_text: r.word,
      definition: r.definition,
      examples: r.examples,
      ai_provider: r.ai_provider,
      notes: r.memory_tip || ''
    })
    ElMessage.success('已保存到单词本')
    lastResult.value = { ...r, from_database: true }
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  } finally {
    saveLoading.value = false
  }
}
</script>

<style scoped>
.ai-container {
  max-width: 800px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.model-select {
  width: 200px;
}

.word-input {
  margin-bottom: 8px;
}

.hint {
  margin: 12px 0 0;
  color: #909399;
  font-size: 13px;
}

.result-block {
  margin-top: 20px;
}

.save-row {
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.muted {
  color: #909399;
  font-size: 13px;
}
</style>
