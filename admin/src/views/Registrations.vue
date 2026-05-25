<template>
  <div class="registrations">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>报名列表</span>
          <el-button type="success" size="small" @click="handleExport">
            <el-icon><Download /></el-icon> 导出
          </el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-select v-model="search.conference_id" placeholder="会议" clearable class="search-item">
          <el-option v-for="c in conferences" :key="c.id" :label="c.title" :value="c.id" />
        </el-select>
        <el-select v-model="search.status" placeholder="状态" clearable class="search-item-sm">
          <el-option label="待审核" :value="0" />
          <el-option label="待缴费" :value="1" />
          <el-option label="已缴费" :value="2" />
          <el-option label="已取消" :value="3" />
        </el-select>
        <el-input v-model="search.keyword" placeholder="姓名/手机" clearable class="search-item" />
        <el-button type="primary" @click="loadList">搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </div>

      <!-- 手机端卡片列表 -->
      <div class="mobile-list" v-if="isMobile">
        <div v-for="item in list" :key="item.id" class="mobile-card">
          <div class="mobile-card-header">
            <span class="name">{{ item.name }}</span>
            <el-tag :type="statusMap[item.status]?.type" size="small">
              {{ statusMap[item.status]?.text }}
            </el-tag>
          </div>
          <div class="mobile-card-body">
            <div class="info-row"><span class="label">手机:</span>{{ item.phone }}</div>
            <div class="info-row"><span class="label">公司:</span>{{ item.company || '-' }}</div>
            <div class="info-row"><span class="label">会议:</span>{{ item.conference_title }}</div>
            <div class="info-row"><span class="label">票种:</span>{{ item.ticket_name }} ¥{{ item.price }}</div>
          </div>
          <div class="mobile-card-footer">
            <span class="time">{{ item.created_at }}</span>
            <div class="actions">
              <el-button type="primary" link size="small" @click="viewDetail(item)">详情</el-button>
              <el-button v-if="item.status === 0" type="success" link size="small" @click="handleAudit(item, 1)">通过</el-button>
            </div>
          </div>
        </div>
        <el-empty v-if="!loading && list.length === 0" description="暂无数据" />
      </div>

      <!-- PC端表格 -->
      <el-table :data="list" v-loading="loading" stripe v-if="!isMobile">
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
        :layout="isMobile ? 'prev, pager, next' : 'total, sizes, prev, pager, next'"
        :small="isMobile"
        @size-change="loadList"
        @current-change="loadList"
        style="margin-top: 16px; justify-content: center"
      />
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="报名详情" width="90%" :fullscreen="isMobile">
      <el-descriptions :column="1" border size="small">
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
        <el-descriptions-item label="住宿">{{ current.accommodation ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="特殊需求">{{ current.special_needs || '无' }}</el-descriptions-item>
        <el-descriptions-item label="报名时间">{{ current.created_at }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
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
const isMobile = ref(false)

const checkMobile = () => {
  isMobile.value = window.innerWidth < 768
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  loadConferences()
  loadList()
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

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
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.search-item {
  width: 160px;
}

.search-item-sm {
  width: 100px;
}

@media (max-width: 768px) {
  .search-item {
    width: 100%;
  }
  .search-item-sm {
    width: calc(50% - 4px);
  }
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

.mobile-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.mobile-card-header .name {
  font-size: 15px;
  font-weight: 500;
}

.mobile-card-body {
  font-size: 13px;
  color: #666;
}

.info-row {
  margin-bottom: 4px;
}

.info-row .label {
  color: #999;
  margin-right: 4px;
}

.mobile-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #eee;
}

.mobile-card-footer .time {
  font-size: 12px;
  color: #999;
}

.mobile-card-footer .actions {
  display: flex;
  gap: 4px;
}
</style>
