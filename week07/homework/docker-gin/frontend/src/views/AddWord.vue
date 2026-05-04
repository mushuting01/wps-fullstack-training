<template>
  <div class="add-word">
    <el-card>
      <template #header>
        <span>{{ isEdit ? '编辑单词' : '添加单词' }}</span>
      </template>

      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="单词" prop="word_text">
          <el-input v-model="form.word_text" placeholder="请输入单词" />
        </el-form-item>

        <el-form-item label="翻译" prop="translation">
          <el-input v-model="form.translation" type="textarea" :rows="2" placeholder="请输入翻译" />
        </el-form-item>

        <el-form-item label="音标">
          <el-input v-model="form.phonetic" placeholder="请输入音标（选填）" />
        </el-form-item>

        <el-form-item label="词性">
          <el-select v-model="form.part_of_speech" placeholder="请选择词性" style="width: 100%">
            <el-option label="名词" value="n." />
            <el-option label="动词" value="v." />
            <el-option label="形容词" value="adj." />
            <el-option label="副词" value="adv." />
            <el-option label="介词" value="prep." />
            <el-option label="连词" value="conj." />
            <el-option label="代词" value="pron." />
            <el-option label="数词" value="num." />
            <el-option label="感叹词" value="interj." />
          </el-select>
        </el-form-item>

        <el-form-item label="例句">
          <el-input v-model="form.example" type="textarea" :rows="3" placeholder="请输入例句（选填）" />
        </el-form-item>

        <el-form-item label="笔记">
          <el-input v-model="form.notes" type="textarea" :rows="3" placeholder="请输入笔记（选填）" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="loading">
            {{ isEdit ? '保存' : '添加' }}
          </el-button>
          <el-button @click="handleCancel">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { wordAPI } from '../utils/api'

const router = useRouter()
const route = useRoute()

const formRef = ref(null)
const loading = ref(false)

const form = reactive({
  word_text: '',
  translation: '',
  phonetic: '',
  part_of_speech: '',
  example: '',
  notes: ''
})

const rules = {
  word_text: [{ required: true, message: '请输入单词', trigger: 'blur' }]
}

const isEdit = computed(() => !!route.params.id)

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        if (isEdit.value) {
          await wordAPI.updateWord(route.params.id, form)
          ElMessage.success('更新成功')
        } else {
          await wordAPI.createWord(form)
          ElMessage.success('添加成功')
        }
        router.push('/words')
      } catch (error) {
        ElMessage.error(error.message || '操作失败')
      } finally {
        loading.value = false
      }
    }
  })
}

const handleCancel = () => {
  router.back()
}

const fetchWordDetail = async (id) => {
  try {
    const res = await wordAPI.getWord(id)
    const data = res.data
    Object.assign(form, {
      word_text: data.word_text,
      translation: data.translation,
      phonetic: data.phonetic || '',
      part_of_speech: data.part_of_speech || '',
      example: data.example || '',
      notes: data.notes || ''
    })
  } catch (error) {
    ElMessage.error('获取单词详情失败')
    router.push('/words')
  }
}

onMounted(() => {
  if (isEdit.value) {
    fetchWordDetail(route.params.id)
  }
})
</script>

<style scoped>
.add-word {
  max-width: 800px;
}
</style>
