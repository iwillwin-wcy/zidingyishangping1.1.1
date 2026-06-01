<template>
  <div>
    <el-card class="search-bar">
      <el-form :inline="true" :model="query">
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="商品名称" clearable @clear="search" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" clearable @change="search" style="width:120px">
            <el-option label="全部" value="" />
            <el-option label="上架" value="on" />
            <el-option label="下架" value="off" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">搜索</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card style="margin-top:16px">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column label="封面" width="80">
          <template #default="{row}">
            <el-image v-if="row.cover" :src="row.cover" style="width:48px;height:48px;border-radius:6px" fit="cover" />
            <div v-else style="width:48px;height:48px;background:#e5e7eb;border-radius:6px" />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" min-width="160" />
        <el-table-column prop="priceYuan" label="价格(元)" width="100" />
        <el-table-column prop="stock" label="库存" width="80" />
        <el-table-column prop="sales" label="销量" width="80" />
        <el-table-column label="状态" width="90">
          <template #default="{row}">
            <el-switch :model-value="row.status === 'on'" @change="toggleStatus(row)" />
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="170" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{row}">
            <el-button type="primary" link @click="edit(row)">编辑</el-button>
            <el-button type="danger" link @click="del(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.page" :page-size="query.pageSize" :total="total"
        layout="total, prev, pager, next" @current-change="load" style="margin-top:16px;justify-content:flex-end" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import request from '../../utils/request'

const router = useRouter()
const list = ref([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ page: 1, pageSize: 10, keyword: '', status: '' })

const load = async () => {
  loading.value = true
  try {
    const data = await request.get('/admin/goods', { params: query })
    list.value = data.list || []
    total.value = data.total
  } catch (e) { /* */ }
  finally { loading.value = false }
}

const search = () => { query.page = 1; load() }
const reset = () => { query.keyword = ''; query.status = ''; search() }

const toggleStatus = async (row) => {
  const newStatus = row.status === 'on' ? 'off' : 'on'
  await request.put(`/admin/goods/${row.id}/status`, { status: newStatus })
  row.status = newStatus
}

const edit = (row) => router.push(`/goods/edit/${row.id}`)
const del = async (row) => {
  await ElMessageBox.confirm('确认删除该商品？', '提示', { type: 'warning' })
  // 后端未实现删除，此处暂用 PUT status=off
  await request.put(`/admin/goods/${row.id}/status`, { status: 'off' })
  load()
}

onMounted(load)
</script>

<style scoped>
.search-bar { margin-bottom: 0; }
</style>
