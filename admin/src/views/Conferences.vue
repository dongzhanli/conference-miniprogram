<template>
  <div class="conferences">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>会议列表</span>
          <el-button type="primary" @click="openDialog()">
            <el-icon><Plus /></el-icon> 新增会议
          </el-button>
        </div>
      </template>
      
      <el-table :data="list" v-loading="loading" stripe>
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
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑会议' : '新增会议'" width="600px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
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

    <!-- 票种弹窗 -->
    <el-dialog v-model="ticketDialogVisible" title="票种管理" width="700px">
      <el-button type="primary" size="small" @click="addTicket" style="margin-bottom: 12px">
        <el-icon><Plus /></el-icon> 添加票种
      </el-button>
      <el-table :data="tickets" stripe>
        <el-table-column prop="name" label="票种名称" width="120" />
        <el-table-column prop="price" label="价格" width="100">
          <template #default="{ row }">¥{{ row.price }}</template>
        </el-table-column>
        <el-table-column prop="quota" label="数量" width="80" />
        <el-table-column prop="sold_count" label="已售" width="80" />
        <el-table-column prop="description" label="说明" />
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="editTicket(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="deleteTicket(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { conferenceApi } from '../api'

const loading = ref(false)
const list = ref([])
const dialogVisible = ref(false)
const ticketDialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref()
const currentConference = ref(null)
const tickets = ref([])

const form = reactive({
  title: '',
  location: '',
  start_time: '',
  end_time: '',
  description: '',
  status: 1
})

const rules = {
  title: [{ required: true, message: '请输入会议名称', trigger: 'blur' }],
  location: [{ required: true, message: '请输入会议地点', trigger: 'blur' }],
  start_time: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  end_time: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

const loadList = async () => {
  loading.value = true
  try {
    const res = await conferenceApi.list()
    list.value = res.data || []
  } catch (e) {
    // error handled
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

const handleSubmit = async () => {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (isEdit.value) {
      await conferenceApi.update(form.id, form)
      ElMessage.success('修改成功')
    } else {
      await conferenceApi.create(form)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch (e) {
    // error handled
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定要删除该会议吗？', '提示', { type: 'warning' })
  await conferenceApi.delete(row.id)
  ElMessage.success('删除成功')
  loadList()
}

const viewTickets = (row) => {
  currentConference.value = row
  tickets.value = row.tickets || []
  ticketDialogVisible.value = true
}

const addTicket = () => {
  ElMessage.info('票种管理功能开发中...')
}

const editTicket = (row) => {
  ElMessage.info('票种编辑功能开发中...')
}

const deleteTicket = (row) => {
  ElMessage.info('票种删除功能开发中...')
}

onMounted(loadList)
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
