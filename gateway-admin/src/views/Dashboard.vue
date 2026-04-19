<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">总请求数</div>
          <div class="stat-value">{{ stats.totalRequests }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">成功请求</div>
          <div class="stat-value success">{{ stats.successRequests }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">失败请求</div>
          <div class="stat-value danger">{{ stats.failedRequests }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">QPS</div>
          <div class="stat-value">{{ stats.qps }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>响应时间</span>
          </template>
          <div class="stat-large">{{ stats.avgResponseTime }}ms</div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>运行时长</span>
          </template>
          <div class="stat-large">{{ formatUptime(stats.uptime) }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span>网关状态</span>
              <el-tag :type="healthStatus === 'healthy' ? 'success' : 'danger'">
                {{ healthStatus === 'healthy' ? '健康' : '异常' }}
              </el-tag>
            </div>
          </template>
          <div>最后更新: {{ lastUpdate }}</div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { getMonitor, healthCheck } from '../api/gateway'

const stats = ref({
  totalRequests: 0,
  successRequests: 0,
  failedRequests: 0,
  qps: 0,
  avgResponseTime: '0',
  uptime: 0,
})

const healthStatus = ref('unknown')
const lastUpdate = ref('-')
let refreshInterval = null

const fetchData = async () => {
  try {
    const [monitorRes, healthRes] = await Promise.all([getMonitor(), healthCheck()])
    stats.value = monitorRes.data
    healthStatus.value = healthRes.data.status === 'ok' ? 'healthy' : 'unhealthy'
    lastUpdate.value = new Date().toLocaleString('zh-CN')
  } catch (error) {
    healthStatus.value = 'error'
  }
}

const formatUptime = (seconds) => {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days}天 ${hours}小时`
  if (hours > 0) return `${hours}小时 ${minutes}分钟`
  return `${minutes}分钟`
}

onMounted(() => {
  fetchData()
  refreshInterval = setInterval(fetchData, 5000)
})

onUnmounted(() => {
  if (refreshInterval) clearInterval(refreshInterval)
})
</script>

<style scoped>
.stat-card {
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 10px;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
}

.stat-value.success {
  color: #67c23a;
}

.stat-value.danger {
  color: #f56c6c;
}

.stat-large {
  font-size: 48px;
  font-weight: bold;
  text-align: center;
  color: #303133;
}
</style>