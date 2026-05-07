<template>
  <div class="categories-page">
    <div class="page-header">
      <h1 class="page-title">📁 分类管理</h1>
      <button class="btn btn-primary" @click="showCreateModal = true">
        ➕ 新建分类
      </button>
    </div>

    <div class="categories-grid">
      <div v-for="category in categories" :key="category.id" class="category-card card">
        <div class="category-header">
          <div class="category-icon-wrapper" :style="{ background: category.color || '#EEF2FF' }">
            <span class="category-icon">{{ category.icon || '📁' }}</span>
          </div>
          <div class="category-info">
            <h3 class="category-name">{{ category.name }}</h3>
            <p class="category-description" v-if="category.description">
              {{ category.description }}
            </p>
          </div>
        </div>

        <div class="category-stats">
          <div class="stat">
            <span class="stat-value">{{ getTaskCount(category.id) }}</span>
            <span class="stat-label">任务</span>
          </div>
          <div class="stat">
            <span class="stat-value">{{ getCompletedTaskCount(category.id) }}</span>
            <span class="stat-label">已完成</span>
          </div>
        </div>

        <div class="category-actions">
          <button 
            class="btn btn-secondary btn-sm"
            @click="editCategory(category)"
          >
            编辑
          </button>
          <button 
            class="btn btn-danger btn-sm"
            @click="confirmDelete(category)"
            :disabled="getTaskCount(category.id) > 0"
          >
            删除
          </button>
        </div>

        <div v-if="getTaskCount(category.id) > 0" class="delete-warning">
          ⚠️ 该分类下有任务，无法删除
        </div>
      </div>

      <div 
        v-if="categories.length === 0" 
        class="empty-state card"
      >
        <div class="empty-icon">📁</div>
        <h3 class="empty-title">暂无分类</h3>
        <p class="empty-text">创建分类来更好地组织您的任务</p>
        <button class="btn btn-primary" @click="showCreateModal = true">
          创建第一个分类
        </button>
      </div>
    </div>

    <div v-if="showCreateModal || showEditModal" class="modal-overlay">
      <div class="modal-content card">
        <h3>{{ showCreateModal ? '新建分类' : '编辑分类' }}</h3>
        
        <form @submit.prevent="handleSubmit">
          <div class="form-group">
            <label class="form-label">分类名称 *</label>
            <input 
              v-model="form.name" 
              type="text" 
              class="form-input" 
              placeholder="输入分类名称"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">描述</label>
            <textarea 
              v-model="form.description" 
              class="form-textarea" 
              placeholder="输入分类描述"
              rows="3"
            ></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">图标</label>
            <div class="icon-picker">
              <button 
                v-for="icon in availableIcons" 
                :key="icon"
                type="button"
                class="icon-btn"
                :class="{ selected: form.icon === icon }"
                @click="form.icon = icon"
              >
                {{ icon }}
              </button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">颜色</label>
            <div class="color-picker">
              <button 
                v-for="color in availableColors" 
                :key="color.value"
                type="button"
                class="color-btn"
                :class="{ selected: form.color === color.value }"
                :style="{ background: color.value }"
                @click="form.color = color.value"
              ></button>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">
              取消
            </button>
            <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
              {{ isSubmitting ? '保存中...' : (showCreateModal ? '创建分类' : '更新分类') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showDeleteModal" class="modal-overlay">
      <div class="modal-content card">
        <h3>确认删除</h3>
        <p>确定要删除分类 "{{ categoryToDelete?.name }}" 吗？</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="cancelDelete">取消</button>
          <button class="btn btn-danger" @click="deleteCategory">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useTaskStore } from '../stores/taskStore'
import { useToastStore } from '../stores/toastStore'

const taskStore = useTaskStore()
const toastStore = useToastStore()

const { categories, tasks } = storeToRefs(taskStore)

const { 
  createCategory, 
  updateCategory, 
  deleteCategory: deleteCategoryFromStore
} = taskStore

const showCreateModal = ref(false)
const showEditModal = ref(false)
const showDeleteModal = ref(false)
const isSubmitting = ref(false)
const categoryToDelete = ref(null)

const availableIcons = [
  '📁', '💼', '🏠', '🛒', '📚', '💪', 
  '🎯', '💡', '🚀', '⭐', '❤️', '🎨'
]

const availableColors = [
  { value: '#EEF2FF', label: '蓝色' },
  { value: '#FEE2E2', label: '红色' },
  { value: '#FEF3C7', label: '黄色' },
  { value: '#D1FAE5', label: '绿色' },
  { value: '#F3E8FF', label: '紫色' },
  { value: '#FCE7F3', label: '粉色' }
]

const form = ref({
  name: '',
  description: '',
  icon: '📁',
  color: '#EEF2FF'
})

const editingCategoryId = ref(null)

function getTaskCount(categoryId) {
  return tasks.value.filter(t => t.categoryId === categoryId).length
}

function getCompletedTaskCount(categoryId) {
  return tasks.value.filter(t => t.categoryId === categoryId && t.isCompleted).length
}

function editCategory(category) {
  editingCategoryId.value = category.id
  form.value = {
    name: category.name,
    description: category.description || '',
    icon: category.icon || '📁',
    color: category.color || '#EEF2FF'
  }
  showEditModal.value = true
}

function confirmDelete(category) {
  categoryToDelete.value = category
  showDeleteModal.value = true
}

function cancelDelete() {
  showDeleteModal.value = false
  categoryToDelete.value = null
}

async function deleteCategory() {
  if (categoryToDelete.value) {
    await deleteCategoryFromStore(categoryToDelete.value.id)
  }
  cancelDelete()
}

function closeModal() {
  showCreateModal.value = false
  showEditModal.value = false
  resetForm()
}

function resetForm() {
  form.value = {
    name: '',
    description: '',
    icon: '📁',
    color: '#EEF2FF'
  }
  editingCategoryId.value = null
}

async function handleSubmit() {
  if (!form.value.name.trim()) return

  isSubmitting.value = true

  try {
    const categoryData = {
      name: form.value.name,
      description: form.value.description,
      icon: form.value.icon,
      color: form.value.color
    }

    if (showCreateModal.value) {
      await createCategory(categoryData)
    } else if (showEditModal.value && editingCategoryId.value) {
      await updateCategory(editingCategoryId.value, categoryData)
    }

    closeModal()
  } catch (error) {
    console.error('保存分类失败:', error)
    toastStore.error('保存分类失败，请重试')
  } finally {
    isSubmitting.value = false
  }
}

onMounted(() => {
  taskStore.loadCategories()
})
</script>

<style scoped>
.categories-page {
  max-width: 1200px;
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

.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.category-card {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.category-header {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
}

.category-icon-wrapper {
  width: 56px;
  height: 56px;
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.category-icon {
  font-size: 1.75rem;
}

.category-info {
  flex: 1;
}

.category-name {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1F2937;
  margin: 0 0 0.25rem 0;
}

.category-description {
  font-size: 0.875rem;
  color: #6B7280;
  margin: 0;
}

.category-stats {
  display: flex;
  gap: 2rem;
  padding: 0.75rem;
  background: #F9FAFB;
  border-radius: 0.5rem;
}

.stat {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: #4F46E5;
}

.stat-label {
  font-size: 0.75rem;
  color: #6B7280;
}

.category-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: auto;
}

.delete-warning {
  font-size: 0.75rem;
  color: #F59E0B;
  padding: 0.5rem;
  background: #FFFBEB;
  border-radius: 0.375rem;
}

.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 3rem;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.empty-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 0.5rem;
}

.empty-text {
  font-size: 0.875rem;
  color: #6B7280;
  margin-bottom: 1.5rem;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  max-width: 500px;
  width: 90%;
  padding: 2rem;
}

.modal-content h3 {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 1.5rem;
}

.icon-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.icon-btn {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #F9FAFB;
  border: 2px solid transparent;
  border-radius: 0.5rem;
  font-size: 1.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.icon-btn:hover {
  background: #F3F4F6;
}

.icon-btn.selected {
  background: #EEF2FF;
  border-color: #4F46E5;
}

.color-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.color-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 3px solid transparent;
  cursor: pointer;
  transition: all 0.2s ease;
}

.color-btn.selected {
  border-color: #4F46E5;
  transform: scale(1.1);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .categories-grid {
    grid-template-columns: 1fr;
  }

  .category-actions {
    flex-direction: column;
  }

  .category-actions .btn {
    width: 100%;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-actions .btn {
    width: 100%;
  }
}
</style>
