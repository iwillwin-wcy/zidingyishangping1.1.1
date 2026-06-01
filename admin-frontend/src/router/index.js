import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { noAuth: true }
  },
  {
    path: '/',
    component: () => import('../views/Layout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: () => import('../views/Dashboard.vue'), meta: { title: '仪表盘', icon: 'Odometer' } },
      { path: 'goods/list', name: 'GoodsList', component: () => import('../views/goods/GoodsList.vue'), meta: { title: '商品列表', icon: 'Goods' } },
      { path: 'goods/add', name: 'GoodsAdd', component: () => import('../views/goods/GoodsEdit.vue'), meta: { title: '新增商品', icon: 'Plus' } },
      { path: 'goods/edit/:id', name: 'GoodsEdit', component: () => import('../views/goods/GoodsEdit.vue'), meta: { title: '编辑商品', hidden: true } },
      { path: 'orders', name: 'Orders', component: () => import('../views/Orders.vue'), meta: { title: '订单管理', icon: 'Document' } },
      { path: 'users', name: 'Users', component: () => import('../views/Users.vue'), meta: { title: '用户管理', icon: 'User' } },
      { path: 'community', name: 'Community', component: () => import('../views/Community.vue'), meta: { title: '社区管理', icon: 'ChatDotSquare' } },
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if (to.path === '/login') {
    if (token) return next('/dashboard')
    return next()
  }
  if (!token) return next('/login')
  next()
})

export default router
