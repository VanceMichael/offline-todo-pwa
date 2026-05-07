<template>
  <div class="task-form-page">
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? '编辑任务' : '创建任务' }}</h1>
      <router-link to="/" class="btn btn-secondary">
        <span>←</span> 返回列表
      </router-link>
    </div>

    <div class="form-container card">
      <form @submit.prevent="handleSubmit">
        <div class="form-section">
          <h2 class="section-title">基本信息</h2>
          
          <div class="form-group">
            <label class="form-label">任务标题 *</label>
            <input 
              v-model="form.title" 
              type="text" 
              class="form-input" 
              placeholder="输入任务标题"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">任务描述</label>
            <textarea 
              v-model="form.description" 
              class="form-textarea" 
              placeholder="输入任务详细描述"
              rows="4"
            ></textarea>
          </div>
        </div>

        <div class="form-section">
          <h2 class="section-title">时间与优先级</h2>
          
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">截止日期</label>
              <input 
                v-model="form.dueDate" 
                type="datetime-local" 
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label class="form-label">优先级</label>
              <select v-model="form.priority" class="form-select">
                <option value="low">低优先级</option>
                <option value="medium" selected>中优先级</option>
                <option value="high">高优先级</option>
              </select>
            </div>
          </div>
        </div>

        <div class="form-section">
          <h2 class="section-title">分类与标签</h2>
          
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">分类</label>
              <select v-model="form.categoryId" class="form-select">
                <option value="">未分类</option>
                <option v-for="category in categories" :key="category.id" :value="category.id">
                  {{ category.name }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">标签</label>
              <div class="tags-input">
                <div class="selected-tags">
                  <span 
                    v-for="(tag, index) in form.tags" 
                    :key="index" 
                    class="tag"
                  >
                    {{ tag }}
                    <button type="button" @click="removeTag(index)" class="tag-remove">×</button>
                  </span>
                </div>
                <input 
                  ref="tagInput"
                  v-model="newTag" 
                  type="text" 
                  class="form-input" 
                  placeholder="输入标签后按回车添加"
                  @keydown.enter.prevent="addTag"
                />
              </div>
            </div>
          </div>

          <div v-if="tags.length > 0" class="suggested-tags">
            <span class="suggested-label">建议标签：</span>
            <button 
              v-for="tag in availableTags" 
              :key="tag.id" 
              type="button"
              class="btn btn-secondary btn-sm"
              :disabled="form.tags.includes(tag.name)"
              @click="addExistingTag(tag.name)"
            >
              {{ tag.name }}
            </button>
          </div>
        </div>

        <div class="form-section">
          <h2 class="section-title">子任务</h2>
          
          <div class="subtasks-container">
            <div 
              v-for="(subtask, index) in form.subtasks" 
              :key="index" 
              class="subtask-item"
            >
              <input 
                v-model="subtask.title" 
                type="text" 
                class="form-input" 
                placeholder="子任务标题"
              />
              <button 
                type="button" 
                class="btn btn-danger btn-sm"
                @click="removeSubtask(index)"
              >
                删除
              </button>
            </div>
          </div>

          <button 
            type="button" 
            class="btn btn-secondary btn-sm"
            @click="addSubtask"
          >
            ➕ 添加子任务
          </button>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" @click="cancelForm">
            取消
          </button>
          <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
            {{ isSubmitting ? '保存中...' : (isEdit ? '更新任务' : '创建任务') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { useTaskStore } from '../stores/taskStore'
import { useToastStore } from '../stores/toastStore'

const route = useRoute()
const router = useRouter()
const taskStore = useTaskStore()
const toastStore = useToastStore()

const isEdit = computed(() => !!route.params.id)
const isSubmitting = ref(false)
const newTag = ref('')

const { categories, tags } = storeToRefs(taskStore)

const { 
  createTask, 
  updateTask, 
  getTaskById,
  createSubtask,
  getSubtasks
} = taskStore

const form = ref({
  title: '',
  description: '',
  dueDate: '',
  priority: 'medium',
  categoryId: '',
  tags: [],
  subtasks: []
})

const availableTags = computed(() => {
  return tags.value.filter(tag => !form.value.tags.includes(tag.name))
})

async function loadTask() {
  if (isEdit.value) {
    const task = await getTaskById(Number(route.params.id))
    if (task) {
      form.value = {
        title: task.title || '',
        description: task.description || '',
        dueDate: task.dueDate ? task.dueDate.slice(0, 16) : '',
        priority: task.priority || 'medium',
        categoryId: task.categoryId || '',
        tags: task.tags || [],
        subtasks: []
      }

      const subtasks = await getSubtasks(task.id)
      form.value.subtasks = subtasks.map(st => ({
        id: st.id,
        title: st.title,
        isCompleted: st.isCompleted
      }))
    } else {
      router.push('/')
    }
  }
}

function addTag() {
  if (newTag.value.trim() && !form.value.tags.includes(newTag.value.trim())) {
    form.value.tags.push(newTag.value.trim())
    newTag.value = ''
  }
}

function addExistingTag(tagName) {
  if (tagName && !form.value.tags.includes(tagName)) {
    form.value.tags.push(tagName)
  }
}

function removeTag(index) {
  form.value.tags.splice(index, 1)
}

function addSubtask() {
  form.value.subtasks.push({
    title: '',
    isCompleted: false
  })
}

function removeSubtask(index) {
  form.value.subtasks.splice(index, 1)
}

async function handleSubmit() {
  if (!form.value.title.trim()) return

  isSubmitting.value = true

  try {
    const taskData = {
      title: form.value.title,
      description: form.value.description,
      dueDate: form.value.dueDate || null,
      priority: form.value.priority,
      categoryId: form.value.categoryId ? Number(form.value.categoryId) : null,
      tags: [...form.value.tags]
    }

    if (isEdit.value) {
      const taskId = Number(route.params.id)
      await updateTask(taskId, taskData)

      const existingSubtasks = await getSubtasks(taskId)
      
      for (const subtask of form.value.subtasks) {
        if (subtask.id) {
          await taskStore.updateSubtask(subtask.id, {
            title: subtask.title,
            isCompleted: subtask.isCompleted
          })
        } else if (subtask.title.trim()) {
          await createSubtask({
            taskId,
            title: subtask.title,
            isCompleted: false
          })
        }
      }

      for (const existing of existingSubtasks) {
        const stillExists = form.value.subtasks.some(st => st.id === existing.id)
        if (!stillExists) {
          await taskStore.deleteSubtask(existing.id)
        }
      }
    } else {
      const newTask = await createTask(taskData)
      
      for (const subtask of form.value.subtasks) {
        if (subtask.title.trim()) {
          await createSubtask({
            taskId: newTask.id,
            title: subtask.title,
            isCompleted: false
          })
        }
      }
    }

    router.push('/')
  } catch (error) {
    console.error('保存任务失败:', error)
    toastStore.error('保存任务失败，请重试')
  } finally {
    isSubmitting.value = false
  }
}

function cancelForm() {
  router.push('/')
}

onMounted(() => {
  loadTask()
})
</script>

<style scoped>
.task-form-page {
  max-width: 800px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1F2937;
}

.form-container {
  padding: 2rem;
}

.form-section {
  margin-bottom: 2rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid #E5E7EB;
}

.form-section:last-of-type {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.section-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 1rem;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
}

.form-row .form-group {
  display: flex;
  flex-direction: column;
}

.tags-input {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.tags-input .form-input {
  margin-top: auto;
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  min-height: 32px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.tag-remove {
  background: none;
  border: none;
  font-size: 1rem;
  cursor: pointer;
  padding: 0;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  margin-left: 0.25rem;
}

.tag-remove:hover {
  background: rgba(0, 0, 0, 0.1);
}

.suggested-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.suggested-label {
  font-size: 0.875rem;
  color: #6B7280;
  font-weight: 500;
}

.subtasks-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.subtask-item {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.subtask-item .form-input {
  flex: 1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #E5E7EB;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .form-container {
    padding: 1rem;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions .btn {
    width: 100%;
  }
}
</style>
