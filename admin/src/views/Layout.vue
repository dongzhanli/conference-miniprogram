<template>
  <el-container class="layout">
    <!-- 手机端遮罩 -->
    <div v-if="isMobile && !isCollapse" class="mask" @click="isCollapse = true"></div>
    
    <el-aside :width="isCollapse ? '0px' : (isMobile ? '220px' : '220px')" :class="['el-aside', { 'mobile-aside': isMobile, 'aside-collapsed': isCollapse }]">
      <div class="logo">
        <el-icon><Calendar /></el-icon>
        <span v-show="!isCollapse">会议管理系统</span>
      </div>
      <el-menu
        :default-active="$route.path"
        router
        background-color="#001529"
        text-color="#fff"
        active-text-color="#1890ff"
        :collapse="false"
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
        <div class="header-left">
          <el-icon 
            v-if="isMobile" 
            class="menu-toggle" 
            @click="isCollapse = !isCollapse"
          >
            <Menu />
          </el-icon>
          <span>{{ $route.meta.title }}</span>
        </div>
        <div class="header-right">
          <span class="user-name">{{ user?.name || '管理员' }}</span>
          <el-button type="primary" link @click="logout">退出</el-button>
        </div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Menu } from '@element-plus/icons-vue'

const router = useRouter()
const isMobile = ref(false)
const isCollapse = ref(true)

const checkMobile = () => {
  isMobile.value = window.innerWidth < 768
  if (!isMobile.value) {
    isCollapse.value = false
  }
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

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
  transition: width 0.3s;
  overflow: hidden;
}

.mobile-aside {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 1000;
}

.aside-collapsed.mobile-aside {
  width: 0 !important;
  overflow: hidden;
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
  white-space: nowrap;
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
  padding: 0 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
  height: 50px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  font-weight: bold;
}

.menu-toggle {
  font-size: 22px;
  cursor: pointer;
  padding: 8px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-name {
  font-size: 14px;
  color: #666;
}

.el-main {
  background: #f5f5f5;
  padding: 16px;
}

.mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
}

/* 手机端表格适配 */
@media (max-width: 768px) {
  .el-main {
    padding: 12px;
  }
}
</style>
