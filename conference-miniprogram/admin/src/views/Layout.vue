<template>
  <el-container class="layout">
    <el-aside width="220px">
      <div class="logo">
        <el-icon><Calendar /></el-icon>
        <span>会议管理系统</span>
      </div>
      <el-menu
        :default-active="$route.path"
        router
        background-color="#001529"
        text-color="#fff"
        active-text-color="#1890ff"
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>工作台</span>
        </el-menu-item>
        <el-menu-item index="/conferences">
          <el-icon><Calendar /></el-icon>
          <span>会议管理</span>
        </el-menu-item>
        <el-menu-item index="/registrations">
          <el-icon><User /></el-icon>
          <span>报名管理</span>
        </el-menu-item>
        <el-menu-item index="/orders">
          <el-icon><Money /></el-icon>
          <span>订单管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header>
        <div class="header-left">{{ $route.meta.title }}</div>
        <div class="header-right">
          <span>{{ user?.name || '管理员' }}</span>
          <el-button type="text" @click="logout">退出</el-button>
        </div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()

const user = computed(() => {
  const u = localStorage.getItem('admin_user')
  return u ? JSON.parse(u) : null
})

const logout = () => {
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_user')
  ElMessage.success('已退出登录')
  router.push('/login')
}
</script>

<style scoped>
.layout {
  height: 100vh;
}

.el-aside {
  background: #001529;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: bold;
  background: #002140;
}

.logo .el-icon {
  font-size: 24px;
  margin-right: 8px;
}

.el-header {
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
}

.header-left {
  font-size: 18px;
  font-weight: bold;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.el-main {
  background: #f5f5f5;
  padding: 20px;
}
</style>
