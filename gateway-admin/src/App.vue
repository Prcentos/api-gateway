<template>
  <div v-if="!isLoginPage" class="app-container">
    <el-container>
      <el-aside width="200px">
        <el-menu
          :default-active="currentPath"
          router
          class="el-menu-vertical"
          background-color="#304156"
          text-color="#bfcbd9"
          active-text-color="#409EFF"
        >
          <el-menu-item index="/dashboard">
            <span>监控大盘</span>
          </el-menu-item>
          <el-menu-item index="/config">
            <span>配置管理</span>
          </el-menu-item>
          <el-menu-item index="/logs">
            <span>实时日志</span>
          </el-menu-item>
          <el-menu-item @click="logout">
            <span>退出登录</span>
          </el-menu-item>
        </el-menu>
      </el-aside>
      <el-container>
        <el-header>
          <h2>API网关管理后台</h2>
        </el-header>
        <el-main>
          <router-view />
        </el-main>
      </el-container>
    </el-container>
  </div>
  <router-view v-else />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const currentPath = computed(() => route.path)
const isLoginPage = computed(() => route.path === '/login')

const logout = () => {
  localStorage.removeItem('adminToken')
  router.push('/login')
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.app-container {
  height: 100vh;
}

.el-container {
  height: 100%;
}

.el-aside {
  background-color: #304156;
}

.el-header {
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  padding: 0 20px;
}

.el-main {
  background-color: #f0f2f5;
  padding: 20px;
}

.el-menu-vertical {
  border-right: none;
}
</style>