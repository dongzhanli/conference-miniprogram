<template>
  <div class="page">
    <el-button type="primary" @click="showDlg=true">新建会议</el-button>
    <el-table :data="list" style="margin-top:20px">
      <el-table-column prop="id" label="ID" width="60"/>
      <el-table-column prop="title" label="标题"/>
      <el-table-column prop="start_time" label="开始时间"/>
      <el-table-column prop="status" label="状态"/>
    </el-table>
  </div>
</template>
<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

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

const form = reactive({ title: '', location: '', start_time: '', end_time: '', description: '', status: 1 })
const ticketForm = reactive({ id: null, name: '', price: 0, stock: -1, status: 1 })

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

const checkMobile = () => { isMobile.value = window.innerWidth < 768 }

onMounted(() => { checkMobile(); window.addEventListener('resize', checkMobile); loadList() })
onUnmounted(() => { window.removeEventListener('resize', checkMobile) })

const loadList = async () => {
  loading.value = true
  try { const { data } = await axios.get('/api/admin/conferences'); list.value = data.data || [] }
  finally { loading.value = false }
}

const openDialog = (row) => {
  isEdit.value = !!row
  Object.assign(form, row || { title: '', location: '', start_time: '', end_time: '', description: '', status: 1 })
  dialogVisible.value = true
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (isEdit.value) { await axios.put('/api/admin/conferences/' + form.id, { ...form }); ElMessage.success('修改成功') }
    else { await axios.post('/api/admin/conferences', { ...form }); ElMessage.success('创建成功') }
    dialogVisible.value = false; loadList()
  } finally { submitting.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定要删除该会议吗？', '提示', { type: 'warning' })
  await axios.delete('/api/admin/conferences/' + row.id); ElMessage.success('删除成功'); loadList()
}

const viewTickets = async (row) => {
  currentConference.value = row
  ticketDialogVisible.value = true
  const { data } = await axios.get('/api/tickets?conferenceId=' + row.id); tickets.value = data.data || []
}

const addTicket = () => {
  isEditTicket.value = false
  Object.assign(ticketForm, { id: null, name: '', price: 0, stock: -1, status: 1 })
  ticketDialogVisible2.value = true
}

const editTicket = (row) => {
  isEditTicket.value = true
  Object.assign(ticketForm, { ...row })
  ticketDialogVisible2.value = true
}

const deleteTicket = async (row) => {
  await ElMessageBox.confirm('确定要删除该票种吗？', '提示', { type: 'warning' })
  await axios.delete('/api/tickets/' + row.id); ElMessage.success('删除成功')
  const { data } = await axios.get('/api/tickets?conferenceId=' + currentConference.value.id); tickets.value = data.data || []
}

const handleTicketSubmit = async () => {
  await ticketFormRef.value.validate()
  const d = { ...ticketForm, conference_id: currentConference.value.id }
  if (isEditTicket.value) {
    await axios.put('/api/tickets/' + ticketForm.id, d); ElMessage.success('修改成功')
  } else {
    await axios.post('/api/tickets', d); ElMessage.success('添加成功')
  }
  ticketDialogVisible2.value = false
  const { data } = await axios.get('/api/tickets?conferenceId=' + currentConference.value.id); tickets.value = data.data || []
}
</script>
