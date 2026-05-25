<template>
  <div class="orders">
    <el-card>
      <template #header>
        <span>订单列表</span>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-select v-model="search.status" placeholder="状态" clearable class="search-item-sm">
          <el-option label="待支付" :value="0" />
          <el-option label="已支付" :value="1" />
          <el-option label="已退款" :value="2" />
        </el-select>
        <el-input v-model="search.order_no" placeholder="订单号" clearable class="search-item" />
        <el-button type="primary" @click="loadList">搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </div>

      <!-- 手机端卡片列表 -->
      <div class="mobile-list" v-if="isMobile">
        <div v-for="item in list" :key="item.id" class="mobile-card">
          <div class="mobile-card-header">
            <span class="order-no">{{ item.order_no?.slice(0, 16) }}...</span>
            <el-tag :type="statusMap[item.status]?.type" size="small">
              {{ statusMap[item.status]?.text }}
            </el-tag>
          </div>
          <div class="mobile-card-body">
            <div class="info-row"><span class="label">用户:</span>{{ item.user_name }}</div>
            <div class="info-row"><span class="label">会议:</span>{{ item.conference_title }}</div>
            <div class="info-row amount"><span class="label">金额:</span>¥{{ item.amount }}</div>
          </div>
          <div class="mobile-card-footer">
            <span class="time">{{ item.created_at }}</span>
            <div class="actions">
              <el-button v-if="item.status === 1" type="warning" link size="small" @click="handleRefund(item)">退款</el-button>
              <el-button v-else type="primary" link size="small" @click="viewDetail(item)">详情</el-button>
            </div>
          </div>
        </div>
        <el-empty v-if="!loading && list.length === 0" description="暂无数据" />
      </div>

      <!-- PC端表格 -->
      <el-table :data="list" v-loading="loading" stripe v-if="!isMobile">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="order_no" label="订单号" width="180" />
        <el-table-column prop="user_name" label="用户" width="100" />
        <el-table-column prop="conference_title" label="会议" min-width="150" />
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">
            <span style="color: #ff4d4f; font-weight: bold">¥{{ row.amount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">
              {{ statusMap[row.status]?.text }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="pay_time" label="支付时间" width="160">
          <template #default="{ row }">{{ row.pay_time || '-' }}</template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 1" type="warning" link @click="handleRefund(row)">退款</el-button>
            <el-button v-else type="primary" link @click="viewDetail(row)">详情</el-button>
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

    <!-- 退款弹窗 -->
    <el-dialog v-model="refundVisible" title="退款处理" width="90%" :fullscreen="isMobile">
      <el-form :model="refundForm" label-width="80px" label-position="top">
        <el-form-item label="订单号">
          <el-input :value="current.order_no" disabled />
        </el-form-item>
        <el-form-item label="退款金额">
          <el-input-number v-model="refundForm.amount" :min="0" :max="current.amount" style="width: 100%" />
        </el-form-item>
        <el-form-item label="退款原因">
          <el-input v-model="refundForm.reason" type="textarea" :rows="2" placeholder="请输入退款原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="refundVisible = false">取消</el-button>
        <el-button type="primary" :loading="refunding" @click="confirmRefund">确认退款</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { orderApi } from '../api'

const loading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const refundVisible = ref(false)
const refunding = ref(false)
const current = ref({})
const isMobile = ref(false)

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

const search = reactive({
  status: '',
  order_no: ''
})

const refundForm = reactive({
  amount: 0,
  reason: ''
})

const statusMap = {
  0: { text: '待支付', type: 'warning' },
  1: { text: '已支付', type: 'success' },
  2: { text: '已退款', type: 'info' }
}

const loadList = async () => {
  loading.value = true
  try {
    const res = await orderApi.list({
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
  Object.assign(search, { status: '', order_no: '' })
  loadList()
}

const handleRefund = (row) => {
  current.value = row
  refundForm.amount = row.amount
  refundForm.reason = ''
  refundVisible.value = true
}

const confirmRefund = async () => {
  if (!refundForm.reason) {
    return ElMessage.warning('请输入退款原因')
  }
  refunding.value = true
  try {
    await orderApi.refund(current.value.id, refundForm)
    ElMessage.success('退款成功')
    refundVisible.value = false
    loadList()
  } catch (e) {
  } finally {
    refunding.value = false
  }
}

const viewDetail = (row) => {
  ElMessage.info('订单详情开发中...')
}
</script>

<style scoped>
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

.mobile-card-header .order-no {
  font-size: 13px;
  color: #666;
  font-family: monospace;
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

.info-row.amount {
  color: #ff4d4f;
  font-weight: 500;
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
