import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'TaskList',
    component: () => import('../views/TaskList.vue'),
    meta: { title: '任务列表' }
  },
  {
    path: '/task/create',
    name: 'TaskCreate',
    component: () => import('../views/TaskForm.vue'),
    meta: { title: '创建任务' }
  },
  {
    path: '/task/edit/:id',
    name: 'TaskEdit',
    component: () => import('../views/TaskForm.vue'),
    meta: { title: '编辑任务' }
  },
  {
    path: '/task/:id',
    name: 'TaskDetail',
    component: () => import('../views/TaskDetail.vue'),
    meta: { title: '任务详情' }
  },
  {
    path: '/timer',
    name: 'PomodoroTimer',
    component: () => import('../views/PomodoroTimer.vue'),
    meta: { title: '番茄钟' }
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('../views/Statistics.vue'),
    meta: { title: '统计' }
  },
  {
    path: '/categories',
    name: 'Categories',
    component: () => import('../views/Categories.vue'),
    meta: { title: '分类管理' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 离线待办` : '离线待办'
  next()
})

export default router
