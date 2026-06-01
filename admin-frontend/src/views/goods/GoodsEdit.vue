<template>
  <el-card>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" style="max-width:600px">
      <el-form-item label="商品名称" prop="name">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="价格(分)" prop="price">
        <el-input-number v-model="form.price" :min="0" />
      </el-form-item>
      <el-form-item label="库存" prop="stock">
        <el-input-number v-model="form.stock" :min="0" />
      </el-form-item>
      <el-form-item label="分类" prop="category_id">
        <el-select v-model="form.category_id" style="width:200px">
          <el-option :value="1" label="双肩包" />
          <el-option :value="2" label="旅行袋" />
          <el-option :value="3" label="配件" />
        </el-select>
      </el-form-item>
      <el-form-item label="封面图URL">
        <el-input v-model="form.cover" placeholder="https://..." />
      </el-form-item>
      <el-form-item label="摘要">
        <el-input v-model="form.summary" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="详情HTML">
        <el-input v-model="form.detail_html" type="textarea" :rows="3" />
      </el-form-item>
      <el-form-item label="图片(JSON)">
        <el-input v-model="form.images" placeholder='["url1","url2"]' />
      </el-form-item>
      <el-form-item label="规格(JSON)">
        <el-input v-model="form.specs" placeholder='{"color":"black","size":"M"}' />
      </el-form-item>
      <el-form-item label="标签(逗号分隔)">
        <el-input v-model="form.tagsInput" placeholder="新品,热卖" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="submitting" @click="submit">保存</el-button>
        <el-button @click="$router.back()">返回</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import request from '../../utils/request'

const route = useRoute()
const router = useRouter()
const formRef = ref(null)
const submitting = ref(false)
const isEdit = computed(() => !!route.params.id)

const form = reactive({
  name: '', price: 0, stock: 0, cover: '', category_id: 1,
  summary: '', detail_html: '', images: '', specs: '', tagsInput: ''
})
const rules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格' }],
}

import { computed } from 'vue'

onMounted(async () => {
  if (isEdit.value) {
    const data = await request.get(`/admin/goods/${route.params.id}`)
    Object.assign(form, {
      name: data.name, price: data.price, stock: data.stock,
      cover: data.cover || '', category_id: data.category_id,
      summary: data.summary || '', detail_html: data.detail_html || '',
      images: JSON.stringify(data.images || []),
      specs: JSON.stringify(data.specs || {}),
      tagsInput: (data.tags || []).join(',')
    })
  }
})

const submit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  const payload = {
    name: form.name, price: form.price, stock: form.stock,
    cover: form.cover, category_id: form.category_id,
    summary: form.summary, detail_html: form.detail_html,
    images: form.images || null,
    specs: form.specs || null,
    tags: form.tagsInput ? form.tagsInput.split(',').map(s => s.trim()).filter(Boolean) : null
  }
  try {
    if (isEdit.value) {
      await request.put(`/admin/goods/${route.params.id}`, payload)
    } else {
      await request.post('/admin/goods', payload)
      router.push('/goods/list')
    }
  } catch (e) { /* */ }
  finally { submitting.value = false }
}
</script>
