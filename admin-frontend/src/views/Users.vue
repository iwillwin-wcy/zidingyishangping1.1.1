<template>
  <div>
    <el-card class="search-bar">
      <el-form :inline="true" :model="query">
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="用户名/昵称" clearable @clear="search" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="query.role" clearable @change="search" style="width:120px">
            <el-option label="全部" value="" />
            <el-option label="管理员" value="admin" />
            <el-option label="用户" value="customer" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">搜索</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card style="margin-top:16px">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column label="头像" width="70">
          <template #default="{row}">
            <el-avatar v-if="row.avatarUrl" :src="row.avatarUrl" :size="36" />
            <el-avatar v-else :size="36">{{ (row.nickName||'U')[0] }}</el-avatar>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="nickName" label="昵称" width="120" />
        <el-table-column label="角色" width="100">
          <template #default="{row}">
            <el-tag :type="row.role==='admin'?'danger':''" size="small">{{ row.role==='admin'?'管理员':'用户' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{row}">
            <el-switch :model-value="row.status === 'active'"
              :disabled="row.username === 'admin'"
              @change="toggleUserStatus(row)" />
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="注册时间" width="170" />
        <el-table-column label="操作" width="140">
          <template #default="{row}">
            <el-button type="primary" link @click="showDetail(row)">详情</el-button>
            <el-button v-if="row.username!=='admin'" type="warning" link
              @click="toggleRole(row)">{{ row.role==='admin'?'降级':'升级' }}</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.page" :page-size="query.pageSize" :total="total"
        layout="total, prev, pager, next" @current-change="load" style="margin-top:16px;justify-content:flex-end" />
    </el-card>

    <el-dialog v-model="detailVisible" title="用户详情" width="500px">
      <el-descriptions v-if="userDetail" :column="1" border>
        <el-descriptions-item label="用户名">{{ userDetail.username || '-' }}</el-descriptions-item>
        <el-descriptions-item label="昵称">{{ userDetail.nickName }}</el-descriptions-item>
        <el-descriptions-item label="角色">{{ userDetail.role==='admin'?'管理员':'用户' }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ userDetail.status==='active'?'正常':'已禁用' }}</el-descriptions-item>
        <el-descriptions-item label="总订单数">{{ userDetail.totalOrders }}</el-descriptions-item>
        <el-descriptions-item label="总消费(元)">{{ userDetail.totalSpent }}</el-descriptions-item>
        <el-descriptions-item label="帖子数">{{ userDetail.postCount }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import request from '../utils/request'

const list=ref([]); const total=ref(0); const loading=ref(false)
const query=reactive({page:1,pageSize:10,keyword:'',role:''})
const userDetail=ref(null); const detailVisible=ref(false)

const load=async()=>{
  loading.value=true
  try{const d=await request.get('/admin/users',{params:query});list.value=d.list;total.value=d.total}
  catch(e){}finally{loading.value=false}
}
const search=()=>{query.page=1;load()}
const toggleUserStatus=async(row)=>{
  const ns=row.status==='active'?'disabled':'active'
  await request.put(`/admin/users/${row.id}/status`,{status:ns})
  row.status=ns
}
const toggleRole=async(row)=>{
  const nr=row.role==='admin'?'customer':'admin'
  await request.put(`/admin/users/${row.id}/role`,{role:nr})
  row.role=nr
}
const showDetail=async(row)=>{
  userDetail.value=await request.get(`/admin/users/${row.id}`)
  detailVisible.value=true
}
onMounted(load)
</script>
