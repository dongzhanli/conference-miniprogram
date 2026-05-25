<template>
  <div class="conferences">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>会议列表</span>
          <el-button type="primary" size="small" @click="openDialog()">
            <el-icon><Plus /></el-icon> 新增
          </el-button>
        </div>
      </template>

      <!-- 手机端卡片列表 -->
      <div class="mobile-list" v-if="isMobile">
        <div v-for="item in list" :key="item.id" class="mobile-card">
          <div class="mobile-card-title">{{ item.title }}</div>
          <div class="mobile-card-info">
            <span><el-icon><Location /></el-icon> {{ item.location }}</span>
          </div>
          <div class="mobile-card-info">
            <span><el-icon><Clock /></el-icon> {{ item.start_time?.slice(0, 10) }}</span>
          </div>
          <div class="mobile-card-footer">
            <el-tag :type="item.status === 1 ? 'success' : 'info'" size="small">
              {{ item.status === 1 ? '进行中' : '已结束' }}
            </el-tag>
            <div class="mobile-card-actions">
              <el-button type="primary" link size="small" @click="openDialog(item)">编辑</el-button>
              <el-button type="primary" link size="small" @click="viewTickets(item)">票种</el-button>
              <el-button type="danger" link size="small" @click="handleDelete(item)">删除</el-button>
            </div>
          </div>
        </div>
        <el-empty v-if="!loading && list.length === 0" description="暂无数据" />
      </div>

      <!-- PC端表格 -->
      <el-table :data="list" v-loading="loading" stripe v-if="!isMobile">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="title" label="会议名称" min-width="200" />
        <el-table-column prop="location" label="地点" width="150" />
        <el-table-column prop="start_time" label="开始时间" width="160" />
        <el-table-column prop="end_time" label="结束时间" width="160" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '进行中' : '已结束' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览量" width="100" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDialog(row)">编辑</el-button>
            <el-button type="primary" link @click="viewTickets(row)">票种</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑会议' : '新增会议'" width="90%" :fullscreen="isMobile">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px" label-position="top">
        <el-form-item label="会议名称" prop="title">
          <el-input v-model="form.title" placeholder="请输入会议名称" />
        </el-form-item>
        <el-form-item label="会议地点" prop="location">
          <el-input v-model="form.location" placeholder="请输入会议地点" />
        </el-form-item>
        <el-form-item label="开始时间" prop="start_time">
          <el-date-picker v-model="form.start_time" type="datetime" placeholder="选择开始时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="结束时间" prop="end_time">
          <el-date-picker v-model="form.end_time" type="datetime" placeholder="选择结束时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="会议描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入会议描述" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 票种列表弹窗 -->
    <el-dialog v-model="ticketDialogVisible" title="票种管理" width="90%" :fullscreen="isMobile">
      <el-button type="primary" size="small" @click="addTicket" style="margin-bottom: 12px">
        <el-icon><Plus /></el-icon> 添加票种
      </el-button>
      <el-table :data="tickets" stripe size="small">
        <el-table-column prop="name" label="名称" min-width="100" />
        <el-table-column prop="price" label="价格" width="80">
          <template #default="{ row }">¥{{ row.price }}</template>
        </el-table-column>
        <el-table-column prop="quantity" label="库存" width="60">
          <template #default="{ row }">{{row.quantity == -1 ? '不限' : row.quantity}}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="60">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="editTicket(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="deleteTicket(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- 票种新增/编辑弹窗 -->
    <el-dialog v-model="ticketDialogVisible2" :title="isEditTicket ? '编辑票种' : '添加票种'" width="400px">
      <el-form :model="ticketForm" :rules="ticketRules" ref="ticketFormRef" label-width="80px" label-position="top">
        <el-form-item label="票种名称" prop="name">
          <el-input v-model="ticketForm.name" placeholder="如：一般标准、会员标准" />
        </el-form-item>
        <el-form-item label="价格（元）" prop="price">
          <el-input-number v-model="ticketForm.price" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="库存（-1表示不限）">
          <el-input-number v-model="ticketForm.quantity" :min="-1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="ticketForm.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="ticketDialogVisible2 = false">取消</el-button>
        <el-button type="primary" @click="handleTicketSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '../api'
import { conferenceApi } from '../api'

const loading = ref(false)
const list = ref([])
const dialogVisible = ref(false)
const ticketDialogVisible = ref(false)
const ticketDialogVisible2 = ref(false)
const isEdit = ref(false)
const isEditTicket = ref(false)
const submitting = ref(false)
const formRef = ref()
const ticketFormRef = ref()
const currentConference = ref(null)
const tickets = ref([])
const isMobile = ref(false)

const form = reactive({
  title: '',
  location: '',
  start_time: '',
  end_time: '',
  description: '',
  status: 1
})

const ticketForm = reactive({
  id: null,
  name: '',
  price: 0,
  quantity: -1,
  status: 1
})

const rules = {
  title: [{ required: true, message: '请输入会议名称', trigger: 'blur' }],
  location: [{ required: true, message: '请输入会议地点', trigger: 'blur' }],
  start_time: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  end_time: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

const ticketRules = {
  name: [{ required: true, message: '请输入票种名称', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格', trigger: 'change' }]
}

const checkMobile = () => {
  isMobile.value = window.innerWidth < 768
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  loadList()
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

const loadList = async () => {
  loading.value = true
  try {
    const res = await conferenceApi.list()
    list.value = res.data || []
  } catch (e) {
    list.value = []
  } finally {
    loading.value = false
  }
}

const openDialog = (row) => {
  isEdit.value = !!row
  if (row) {
    Object.assign(form, row)
  } else {
    Object.assign(form, { title: '', location: '', start_time: '', end_time: '', description: '', status: 1 })
  }
  dialogVisible.value = true
}


const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定要删除该会议吗？', '提示', { type: 'warning' })
  await conferenceApi.delete(row.id)
  ElMessage.success('删除成功')
  loadList()
}

const viewTickets = async (row) => {
  currentConference.value = row
  ticketDialogVisible.value = true
  const res = await api.get('/tickets?conferenceId=' + row.id)
  tickets.value = res.data || []
}

const loadTickets = async (conferenceId) => {
  const res = await api.get('/tickets?conferenceId=' + conferenceId)
  tickets.value = res.data || []
}

const addTicket = () => {
  isEditTicket.value = false
  Object.assign(ticketForm, { id: null, name: '', price: 0, quantity: -1, status: 1 })
  ticketDialogVisible2.value = true
}

const editTicket = (row) => {
  isEditTicket.value = true
  Object.assign(ticketForm, { ...row })
  ticketDialogVisible2.value = true
}

const deleteTicket = async (row) => {
  await ElMessageBox.confirm('确定要删除该票种吗？', '提示', { type: 'warning' })
  await api.delete('/tickets/' + row.id)
  ElMessage.success('删除成功')
  const res = await api.get('/tickets?conferenceId=' + currentConference.value.id)
  tickets.value = res.data || []
}

const handleTicketSubmit = async () => {
  await ticketFormRef.value.validate()
  const d = { ...ticketForm, conference_id: currentConference.value.id }
  delete d.id
  if (isEditTicket.value) {
    await api.put('/tickets/' + ticketForm.id, d)
    ElMessage.success('修改成功')
  } else {
    await api.post('/tickets', d)
    ElMessage.success('添加成功')
  }
  ticketDialogVisible2.value = false
  const res = await api.get('/tickets?conferenceId=' + currentConference.value.id)
  tickets.value = res.data || []
}
const handleSubmit = async () => {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (isEdit.value) {
      await conferenceApi.update(form.id, { ...form })
      ElMessage.success('修改成功')
    } else {
      await conferenceApi.create({ ...form })
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
    loadList()
  } catch (e) {
    // 错误已由拦截器处理
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mobile-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mobile-card {
  background: #fafafa;
  border-radius: 8px;
  padding: 12px;
}

.mobile-card-title {
  font-size: 15px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.mobile-card-info {
  font-size: 13px;
  color: #666;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.mobile-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
  padding-top: 10px;
  border-top:1px solid #eee;
}

.mobile-card-actions {
  display: flex;
  gap: 4px;
}
</style>
