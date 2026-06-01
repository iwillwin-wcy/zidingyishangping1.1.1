<template>
  <div>
    <el-row :gutter="20">
      <el-col :span="6" v-for="item in cards" :key="item.label">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-label">{{ item.label }}</div>
          <div class="stat-value" :style="{color:item.color}">{{ item.value }}</div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../utils/request'

const cards = ref([])

onMounted(async () => {
  try {
    const data = await request.get('/admin/dashboard/stats')
    cards.value = [
      { label: '今日订单', value: data.todayOrders, color: '#3B82F6' },
      { label: '今日销售额(元)', value: data.todaySales, color: '#10B981' },
      { label: '近7天订单', value: data.weekOrders, color: '#8B5CF6' },
      { label: '近7天销售额(元)', value: data.weekSales, color: '#F59E0B' },
      { label: '总用户数', value: data.totalUsers, color: '#EC4899' },
      { label: '今日新增用户', value: data.newUsersToday, color: '#6366F1' },
      { label: '帖子总数', value: data.postCount, color: '#14B8A6' },
      { label: '待审核帖子', value: data.pendingReviewPosts, color: '#EF4444' },
    ]
  } catch (e) { /* empty */ }
})
</script>

<style scoped>
.stat-card { text-align: center; padding: 8px; cursor: default; }
.stat-label { font-size: 13px; color: #6b7280; margin-bottom: 10px; }
.stat-value { font-size: 28px; font-weight: 700; }
</style>
