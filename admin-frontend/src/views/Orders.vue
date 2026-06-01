<template>
  <div>
    <el-card class="search-bar">
      <el-form :inline="true" :model="query">
        <el-form-item label="状态">
          <el-select v-model="query.status" clearable @change="search" style="width:130px">
            <el-option label="全部" value="" />
            <el-option label="待付款" value="pending" />
            <el-option label="已付款" value="paid" />
            <el-option label="已发货" value="shipped" />
            <el-option label="已退款" value="refunded" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="订单号/收货人/手机号" clearable @clear="search" @keyup.enter="search" style="width:220px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">搜索</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card style="margin-top:16px">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="订单号" width="180" />
        <el-table-column prop="nickName" label="用户" width="100" />
        <el-table-column prop="amountYuan" label="金额(元)" width="100" />
        <el-table-column label="状态" width="100">
          <template #default="{row}">
            <el-tag :type="statusType(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="下单时间" width="170" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{row}">
            <el-button type="primary" link @click="showDetail(row)">详情</el-button>
            <el-button v-if="row.status==='paid'" type="success" link @click="showShip(row)">发货</el-button>
            <el-button v-if="row.refundStatus" type="warning" link @click="showRefund(row)">退款处理</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.page" :page-size="query.pageSize" :total="total"
        layout="total, prev, pager, next" @current-change="load" style="margin-top:16px;justify-content:flex-end" />
    </el-card>

    <!-- 详情对话框 -->
    <el-dialog v-model="detailVisible" title="订单详情" width="700px">
      <div v-if="detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单号">{{ detail.id }}</el-descriptions-item>
          <el-descriptions-item label="金额">¥{{ detail.amountYuan }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ statusText(detail.status) }}</el-descriptions-item>
          <el-descriptions-item label="快递单号">{{ detail.trackingNumber || '-' }}</el-descriptions-item>
          <el-descriptions-item label="收货人" v-if="detail.address">{{ detail.address.receiver }}</el-descriptions-item>
          <el-descriptions-item label="手机" v-if="detail.address">{{ detail.address.phone }}</el-descriptions-item>
          <el-descriptions-item label="地址" :span="2" v-if="detail.address">
            {{ detail.address.province }}{{ detail.address.city }}{{ detail.address.district }} {{ detail.address.detail }}
          </el-descriptions-item>
        </el-descriptions>
        <h4 style="margin-top:16px">商品明细</h4>
        <el-table :data="detail.items" size="small">
          <el-table-column prop="name" label="商品" />
          <el-table-column prop="priceYuan" label="单价(元)" width="100" />
          <el-table-column prop="quantity" label="数量" width="80" />
        </el-table>
      </div>
    </el-dialog>

    <!-- 发货对话框 -->
    <el-dialog v-model="shipVisible" title="发货" width="400px">
      <el-input v-model="trackingNumber" placeholder="请输入快递单号" />
      <template #footer>
        <el-button @click="shipVisible=false">取消</el-button>
        <el-button type="primary" :loading="shipLoading" @click="doShip">确认发货</el-button>
      </template>
    </el-dialog>

    <!-- 退款处理 -->
    <el-dialog v-model="refundVisible" title="退款处理" width="400px">
      <p>请选择处理方式：</p>
      <template #footer>
        <el-button @click="doRefund('reject')">拒绝</el-button>
        <el-button type="danger" @click="doRefund('approve')">同意退款</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import request from '../utils/request'

const list = ref([]); const total = ref(0); const loading = ref(false)
const query = reactive({ page:1, pageSize:10, status:'', keyword:'' })
const detail = ref(null); const detailVisible = ref(false)
const shipVisible = ref(false); const shipLoading = ref(false)
const trackingNumber = ref(''); const shipOrderId = ref('')
const refundVisible = ref(false); const refundOrderId = ref('')

const load = async () => {
  loading.value = true
  try { const d = await request.get('/admin/orders', { params: query }); list.value = d.list; total.value = d.total }
  catch(e){} finally{loading.value=false}
}
const search = () => { query.page=1; load() }
const statusType = (s) => ({ pending:'warning', paid:'', shipped:'success', refunded:'danger' }[s]||'info')
const statusText = (s) => ({ pending:'待付款', paid:'已付款', shipped:'已发货', refunded:'已退款' }[s]||s)

const showDetail = async (row) => {
  detail.value = await request.get(`/admin/orders/${row.id}`)
  detailVisible.value = true
}
const showShip = (row) => { shipOrderId.value = row.id; trackingNumber.value = ''; shipVisible.value = true }
const doShip = async () => {
  shipLoading.value = true
  try { await request.put(`/admin/orders/${shipOrderId.value}/ship`, { trackingNumber: trackingNumber.value }); shipVisible.value = false; load() }
  catch(e){} finally{shipLoading.value=false}
}
const showRefund = (row) => { refundOrderId.value = row.id; refundVisible.value = true }
const doRefund = async (action) => {
  await request.put(`/admin/orders/${refundOrderId.value}/refund`, { action })
  refundVisible.value = false; load()
}
onMounted(load)
</script>
