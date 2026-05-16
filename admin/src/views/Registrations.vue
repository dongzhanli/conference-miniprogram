<template>
  <div class="registrations">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>报名列表</span>
          <el-button type="success" @click="handleExport">
            <el-icon><Download /></el-icon> 导出Excel
          </el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <el-form :inline="true" :model="search" class="search-form">
        <el-form-item label="会议">
          <el-select v-model="search.conference_id" placeholder="全部" clearable style="width: 200px">
            <el-option v-for="c in conferences" :key="c.id" :label="c.title" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="search.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="待审核" :value="0" />
            <el-option label="待缴费" :value="1" />
            <el-option label="已缴费" :value="2" />
            <el-option label="已取消" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="姓名/手机">
          <el-input v-model="search.keyword" placeholder="姓名或手机号" clearable style="width: 150px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadList">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="name" label="姓名" width="80" />
        <el-table-column prop="phone" label="手机号" width="120" />
        <el-table-column prop="company" label="公司" min-width="150" />
        <el-table-column prop="conference_title" label="会议" min-width="180" />
        <el-table-column prop="ticket_name" label="票种" width="80" />
        <el-table-column prop="price" label="金额" width="80">
          <template #default="{ row }">¥{{ row.price }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">
              {{ statusMap[row.status]?.text }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="报名时间" width="160" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="viewDetail(row)">详情</el-button>
            <el-button v-if="row.status === 0" type="success" link @click="handleAudit(row, 1)">通过</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @size-change="loadList"
        @current-change="loadList"
        style="margin-top: 16px; justify-content: flex-end"
      />
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="报名详情" width="500px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="姓名">{{ current.name }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ current.phone }}</el-descriptions-item>
        <el-descriptions-item label="公司">{{ current.company }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ current.email }}</el-descriptions-item>
        <el-descriptions-item label="会议">{{ current.conference_title }}</el-descriptions-item>
        <el-descriptions-item label="票种">{{ current.ticket_name }}</el-descriptions-item>
        <el-descriptions-item label="金额">¥{{ current.price }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusMap[current.status]?.type">{{ statusMap[current.status]?.text }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="是否住宿">{{ current.accommodation ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="特殊需求">{{ current.special_needs || '无' }}</el-descriptions-item>
        <el-descriptions-item label="报名时间">{{ current.created_at }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { registrationApi, conferenceApi } from '../api'

const loading = ref(false)
const list = ref([])
const conferences = ref([])
const detailVisible = ref(false)
const current = ref({})
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const search = reactive({
  conference_id: '',
  status: '',
  keyword: ''
})

const statusMap = {
  0: { text: '待审核', type: 'info' },
  1: { text: '待缴费', type: 'warning' },
  2: { text: '已缴费', type: 'success' },
  3: { text: '已取消', type: 'danger' }
}

const loadConferences = async () => {
  try {
    const res = await conferenceApi.list()
    conferences.value = res.data || []
  } catch (e) {}
}

const loadList = async () => {
  loading.value = true
  try {
    const res = await registrationApi.list({
      page: page.value,
      pageSize: pageSize.value,
      ...search
    })
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } catch (e) {
    // error handled
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  Object.assign(search, { conference_id: '', status: '', keyword: '' })
  loadList()
}

const viewDetail = (row) => {
  current.value = row
  detailVisible.value = true
}

const handleAudit = async (row, status) => {
  await registrationApi.update(row.id, { status })
  ElMessage.success('审核通过')
  loadList()
}

const handleExport = () => {
  ElMessage.info('导出功能开发中...')
}

onMounted(() => {
  loadConferences()
  loadList()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-form {
  margin-bottom: 16px;
}
</style>
