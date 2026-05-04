<template>
  <div class="words-container">
    <el-card>
      <template #header>
        <div class="header-actions">
          <span>我的单词本</span>
          <el-button type="primary" @click="$router.push('/words/add')">
            <el-icon><Plus /></el-icon> 添加单词
          </el-button>
        </div>
      </template>

      <!-- 搜索框 -->
      <div class="search-box">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索单词或翻译..."
          @keyup.enter="handleSearch"
          clearable
          style="width: 300px"
        >
          <template #append>
            <el-button @click="handleSearch">搜索</el-button>
          </template>
        </el-input>
      </div>

      <!-- 单词列表 -->
      <el-table :data="wordList" stripe style="width: 100%" v-loading="loading">
        <el-table-column prop="word_text" label="单词" width="120" />
        <el-table-column prop="phonetic" label="音标" width="120" />
        <el-table-column prop="translation" label="释义" min-width="140" show-overflow-tooltip />
        <el-table-column label="例句预览" min-width="160" show-overflow-tooltip>
          <template #default="scope">
            <span v-if="scope.row.examples?.length === 3">{{ scope.row.examples[0] }}</span>
            <span v-else-if="scope.row.example">{{ scope.row.example }}</span>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column prop="ai_provider" label="AI" width="90" />
        <el-table-column prop="part_of_speech" label="词性" width="72" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="handleEdit(scope.row.id)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
            <el-button link type="success" @click="handleAIExplain(scope.row.word_text)">智能查询</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 智能查询（与 AI 页同源逻辑） -->
    <el-dialog v-model="aiDialogVisible" title="智能查询" width="640px">
      <div class="ai-content" v-loading="aiLoading">
        <template v-if="aiDetail">
          <p><strong>释义</strong></p>
          <p class="ai-block">{{ aiDetail.definition }}</p>
          <p><strong>例句</strong></p>
          <ol class="ai-list">
            <li v-for="(ex, i) in aiDetail.examples" :key="i">{{ ex }}</li>
          </ol>
          <p v-if="aiDetail.memory_tip"><strong>记忆技巧</strong></p>
          <p v-if="aiDetail.memory_tip" class="ai-block">{{ aiDetail.memory_tip }}</p>
          <p class="ai-meta">来源：{{ aiDetail.ai_provider }}{{ aiDetail.from_database ? '（单词本）' : '' }}</p>
        </template>
        <el-empty v-else description="暂无内容" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { wordAPI } from '../utils/api'

const router = useRouter()

const loading = ref(false)
const wordList = ref([])
const searchKeyword = ref('')

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const aiDialogVisible = ref(false)
const aiLoading = ref(false)
const aiDetail = ref(null)

const fetchWords = async () => {
  loading.value = true
  try {
    let res
    if (searchKeyword.value) {
      res = await wordAPI.searchWords(searchKeyword.value)
      wordList.value = res.data.list || []
      pagination.total = wordList.value.length
    } else {
      res = await wordAPI.getWordsPage({
        page: pagination.page,
        page_size: pagination.pageSize
      })
      wordList.value = res.data.list || []
      pagination.total = res.data.total || 0
    }
  } catch (error) {
    ElMessage.error('获取单词列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchWords()
}

const handleSizeChange = () => {
  pagination.page = 1
  fetchWords()
}

const handlePageChange = () => {
  fetchWords()
}

const handleEdit = (id) => {
  router.push(`/words/edit/${id}`)
}

const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这个单词吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await wordAPI.deleteWord(id)
    ElMessage.success('删除成功')
    fetchWords()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleAIExplain = async (word) => {
  aiDialogVisible.value = true
  aiLoading.value = true
  aiDetail.value = null
  try {
    const res = await wordAPI.smartLookup(word, 'qwen')
    const d = res.data
    aiDetail.value = {
      definition: d.definition,
      examples: d.examples || [],
      memory_tip: d.memory_tip || '',
      ai_provider: d.ai_provider,
      from_database: d.from_database
    }
  } catch (error) {
    ElMessage.error(error.message || '智能查询失败')
  } finally {
    aiLoading.value = false
  }
}

onMounted(() => {
  fetchWords()
})
</script>

<style scoped>
.header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-box {
  margin-bottom: 20px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.ai-content {
  min-height: 200px;
  white-space: pre-wrap;
  line-height: 1.8;
}

.ai-block {
  margin: 0 0 12px;
}

.ai-list {
  margin: 0 0 12px;
  padding-left: 20px;
}

.ai-meta {
  margin: 0;
  font-size: 12px;
  color: #909399;
}
</style>
