<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="logo">曜行 YAOXING</div>
      <el-menu :default-active="route.path" router background-color="#111827" text-color="#9ca3af" active-text-color="#fff" :collapse="false">
        <el-menu-item index="/dashboard">
          <el-icon><Odometer /></el-icon><span>仪表盘</span>
        </el-menu-item>
        <el-sub-menu index="goods">
          <template #title><el-icon><Goods /></el-icon><span>商品管理</span></template>
          <el-menu-item index="/goods/list">商品列表</el-menu-item>
          <el-menu-item index="/goods/add">新增商品</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="/orders">
          <el-icon><Document /></el-icon><span>订单管理</span>
        </el-menu-item>
        <el-menu-item index="/users">
          <el-icon><User /></el-icon><span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/community">
          <el-icon><ChatDotSquare /></el-icon><span>社区管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div class="header-left">{{ route.meta.title || '' }}</div>
        <div class="header-right">
          <span class="admin-name">{{ adminName }}</span>
          <el-button text @click="handleLogout">退出登录</el-button>
        </div>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()
const adminInfo = JSON.parse(localStorage.getItem('adminInfo') || '{}')
const adminName = computed(() => adminInfo.nickName || adminInfo.username || '管理员')

const handleLogout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('adminInfo')
  router.push('/login')
}
</script>

<style scoped>
.layout { height: 100vh; }
.aside { background: #111827; overflow-y: auto; }
.logo { color: #fff; font-size: 16px; font-weight: 700; padding: 20px 16px; text-align: center; border-bottom: 1px solid #1f2937; }
.header { background: #fff; border-bottom: 1px solid #e5e7eb; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; height: 56px; }
.header-left { font-size: 16px; font-weight: 600; color: #111827; }
.header-right { display: flex; align-items: center; gap: 12px; }
.admin-name { color: #6b7280; font-size: 14px; }
.main { background: #f3f4f6; padding: 20px; }
</style>
