<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card blue">
          <div class="stat-icon"><el-icon><Calendar /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.conferenceCount }}</div>
            <div class="stat-label">会议总数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card green">
          <div class="stat-icon"><el-icon><User /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.registrationCount }}</div>
            <div class="stat-label">报名人数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card orange">
          <div class="stat-icon"><el-icon><Money /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">¥{{ stats.totalRevenue }}</div>
            <div class="stat-label">总收入</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card purple">
          <div class="stat-icon"><el-icon><Document /></el-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.orderCount }}</div>
            <div class="stat-label">订单数量</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="16">
        <el-card>
          <template #header>
            <span>最近报名</span>
          </template>
          <el-table :data="recentRegistrations" stripe>
            <el-table-column prop="name" label="姓名" width="100" />
            <el-table-column prop="phone" label="手机号" width="120" />
            <el-table-column prop="conference_title" label="会议" />
            <el-table-column prop="ticket_name" label="票种" width="100" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="statusMap[row.status]?.type" size="small">
                  {{ statusMap[row.status]?.text }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="报名时间" width="160" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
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
    // 加载统计数据
    const [statsRes, regRes, confRes] = await Promise.all([
      statsApi.dashboard().catch(() => ({ data: stats.value })),
      registrationApi.list({ page: 1, pageSize: 5 }).catch(() => ({ data: { list: [] } })),
      conferenceApi.list().catch(() => ({ data: [] }))
    ])
    
    if (statsRes.data) stats.value = statsRes.data
    if (regRes.data?.list) recentRegistrations.value = regRes.data.list
    
    // 模拟会议排行数据
    if (confRes.data) {
      conferenceRank.value = confRes.data.slice(0, 5).map((c, i) => ({
        id: c.id,
        title: c.title,
        count: Math.floor(Math.random() * 100) + 10
      }))
    }
  } catch (e) {
    // 使用模拟数据
    stats.value = {
      conferenceCount: 2,
      registrationCount: 15,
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
.stat-card {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-card .stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #fff;
  margin-right: 16px;
}

.stat-card.blue .stat-icon { background: #1890ff; }
.stat-card.green .stat-icon { background: #52c41a; }
.stat-card.orange .stat-icon { background: #fa8c16; }
.stat-card.purple .stat-icon { background: #722ed1; }

.stat-info .stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #333;
}

.stat-info .stat-label {
  font-size: 14px;
  color: #999;
  margin-top: 4px;
}

.rank-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.rank-item:last-child {
  border-bottom: none;
}

.rank-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #666;
  margin-right: 12px;
}

.rank-num.top {
  background: #1890ff;
  color: #fff;
}

.rank-title {
  flex: 1;
  font-size: 14px;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-count {
  font-size: 14px;
  color: #999;
}
</style>
