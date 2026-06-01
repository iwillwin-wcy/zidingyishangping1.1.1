<template>
  <div>
    <el-card class="search-bar">
      <el-form :inline="true" :model="query">
        <el-form-item label="审核状态">
          <el-select v-model="query.reviewStatus" clearable @change="search" style="width:130px">
            <el-option label="全部" value="" />
            <el-option label="待审核" value="pending" />
            <el-option label="已通过" value="approved" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">搜索</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card style="margin-top:16px">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="帖子ID" width="100">
          <template #default="{row}"><span style="font-size:12px;color:#999">{{ row.id.substring(0,12) }}...</span></template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="140" />
        <el-table-column prop="authorName" label="作者" width="100" />
        <el-table-column prop="like_count" label="赞" width="60" />
        <el-table-column prop="comment_count" label="评论" width="60" />
        <el-table-column label="审核状态" width="100">
          <template #default="{row}">
            <el-tag :type="reviewType(row.review_status)" size="small">{{ reviewText(row.review_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="发布时间" width="170" />
        <el-table-column label="操作" width="180">
          <template #default="{row}">
            <el-button v-if="row.review_status==='pending'" type="success" link @click="review(row.id,'approved')">通过</el-button>
            <el-button v-if="row.review_status==='pending'" type="danger" link @click="review(row.id,'rejected')">拒绝</el-button>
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
import request from '../utils/request'

const list=ref([]); const total=ref(0); const loading=ref(false)
const query=reactive({page:1,pageSize:10,reviewStatus:''})

const load=async()=>{
  loading.value=true
  try{
    const data=await request.get('/admin/community/posts',{params:query})
    list.value=data.list||[]; total.value=data.total||data.length
  }catch(e){}finally{loading.value=false}
}
const search=()=>{query.page=1;load()}
const reviewType=(s)=>({pending:'warning',approved:'success',rejected:'danger'}[s]||'info')
const reviewText=(s)=>({pending:'待审核',approved:'已通过',rejected:'已拒绝'}[s]||s)
const review=async(id,status)=>{
  await request.put(`/admin/community/posts/${id}/review`,{reviewStatus:status})
  load()
}
onMounted(load)
</script>
