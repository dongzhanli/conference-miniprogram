<template>
  <div class="dashboard">
    <el-row :gutter="16">
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card blue">
          <div class="stat-icon"><el-icon><Calendar /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.conferenceCount }}</div>
            <div class="stat-label">会议总数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card green">
          <div class="stat-icon"><el-icon><User /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.registrationCount || 0 }}</div>
            <div class="stat-label">报名人数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card orange">
          <div class="stat-icon"><el-icon><Money /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">¥{{ stats.totalRevenue }}</div>
            <div class="stat-label">总收入</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card purple">
          <div class="stat-icon"><el-icon><Document /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.orderCount }}</div>
            <div class="stat-label">订单数量</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mt-16">
      <el-col :xs="24" :sm="16">
        <el-card>
          <template #header>
            <span>最近报名</span>
          </template>
          <el-table :data="recentRegistrations" stripe size="small">
            <el-table-column prop="name" label="姓名" min-width="80" />
            <el-table-column prop="phone" label="手机号" min-width="110" />
            <el-table-column prop="conference_title" label="会议" min-width="120" show-overflow-tooltip />
            <el-table-column prop="ticket_name" label="票种" min-width="80" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="statusMap[row.status]?.type" size="small">
                  {{ statusMap[row.status]?.text }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card class="rank-card">
          <template #header>
            <span>会议报名排行</span>
          </template>
          <div v-for="(item, index) in conferenceRank" :key="item.id" class="rank-item">
            <span class="rank-num" :class="{ top: index < 3 }">{{ index + 1 }}</span>
            <span class="rank-title">{{ item.title }}</span>
            <span class="rank-count">{{ item.count }}人</span>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { statsApi, registrationApi, conferenceApi } from '../api'

const stats = ref({
  conferenceCount: 0,
  registrationCount: 0,
  totalRevenue: 0,
  orderCount: 0
})

const recentRegistrations = ref([])
const conferenceRank = ref([])

const statusMap = {
  0: { text: '待审核', type: 'info' },
  1: { text: '待缴费', type: 'warning' },
  2: { text: '已缴费', type: 'success' },
  3: { text: '已取消', type: 'danger' }
}

onMounted(async () => {
  try {
    const [statsRes, regRes, confRes] = await Promise.all([
      statsApi.dashboard().catch(() => ({ data: stats.value })),
      registrationApi.list({ page: 1, pageSize: 5 }).catch(() => ({ data: { list: [] } })),
      conferenceApi.list().catch(() => ({ data: [] }))
    ])
    
    if (statsRes.data) stats.value = statsRes.data
    if (regRes.data?.list) recentRegistrations.value = regRes.data.list
    
    if (confRes.data) {
      conferenceRank.value = confRes.data.slice(0, 5).map(c => ({
        id: c.id,
        title: c.title,
        count: c.reg_count || 0
      }))
    }
  } catch (e) {
    stats.value = {
      conferenceCount: 2,
      total_registrations: 0,
      totalRevenue: 8500,
      orderCount: 12
    }
    conferenceRank.value = [
      { id: 1, title: '2026钢铁行业数字化转型峰会', count: 45 },
      { id: 2, title: '智能制造技术研讨会', count: 32 }
    ]
  }
})
</script>

<style scoped>
.mt-16 {
  margin-top: 16px;
}

.stat-card {
  display: flex;
  align-items: center;
  padding: 16px;
}

.stat-card .stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #fff;
  margin-right: 12px;
  flex-shrink: 0;
}

.stat-card.blue .stat-icon { background: #1890ff; }
.stat-card.green .stat-icon { background: #52c41a; }
.stat-card.orange .stat-icon { background: #fa8c16; }
.stat-card.purple .stat-icon { background: #722ed1; }

.stat-info .stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #333;
}

.stat-info .stat-label {
  font-size: 13px;
  color: #999;
  margin-top: 2px;
}

.rank-card {
  margin-top: 16px;
}

@media (min-width: 768px) {
  .rank-card {
    margin-top: 0;
  }
}

.rank-item {
  display: flex;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}

.rank-item:last-child {
  border-bottom: none;
}

.rank-num {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #666;
  margin-right: 10px;
  flex-shrink: 0;
}

.rank-num.top {
  background: #1890ff;
  color: #fff;
}

.rank-title {
  flex: 1;
  font-size: 13px;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-count {
  font-size: 13px;
  color: #999;
  margin-left: 8px;
}

@media (max-width: 768px) {
  .stat-card {
    padding: 12px;
  }
  
  .stat-card .stat-icon {
    width: 40px;
    height: 40px;
    font-size: 20px;
    margin-right: 10px;
  }
  
  .stat-info .stat-value {
    font-size: 20px;
  }
  
  .stat-info .stat-label {
    font-size: 12px;
  }
}
</style>
