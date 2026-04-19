<template>
  <div class="logs">
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span>实时日志</span>
          <el-button @click="clearLogs">清空</el-button>
        </div>
      </template>

      <div class="log-container" ref="logContainer">
        <div v-for="(log, index) in logs" :key="index" class="log-line">
          <span class="log-time">{{ log.time }}</span>
          <span :class="['log-level', log.level]">{{ log.level }}</span>
          <span class="log-message">{{ log.message }}</span>
        </div>
        <div v-if="logs.length === 0" class="no-logs">
          暂无日志
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'

const logs = ref([])
const logContainer = ref(null)
let logInterval = null

const mockLogs = [
  { time: '2024-01-01 10:00:00', level: 'info', message: 'Gateway starting on port 3000' },
  { time: '2024-01-01 10:00:01', level: 'info', message: 'Config loaded successfully' },
  { time: '2024-01-01 10:00:02', level: 'info', message: 'Health check endpoint registered at /gateway/health' },
  { time: '2024-01-01 10:00:05', level: 'info', message: 'Request: GET /api/user/profile - 200 OK' },
  { time: '2024-01-01 10:00:10', level: 'warn', message: 'Rate limit exceeded for IP: 192.168.1.100' },
  { time: '2024-01-01 10:00:15', level: 'error', message: 'Proxy error: Connection refused to user-service:8080' },
  { time: '2024-01-01 10:00:20', level: 'info', message: 'Config hot reload triggered' },
]

const addMockLog = () => {
  const level = Math.random()
  const log = mockLogs[Math.floor(Math.random() * mockLogs.length)]
  logs.value.push({ ...log, time: new Date().toLocaleString('zh-CN') })
  if (logs.value.length > 100) {
    logs.value.shift()
  }
  nextTick(() => {
    if (logContainer.value) {
      logContainer.value.scrollTop = logContainer.value.scrollHeight
    }
  })
}

const clearLogs = () => {
  logs.value = []
}

onMounted(() => {
  logs.value = [...mockLogs]
  logInterval = setInterval(addMockLog, 5000)
})

onUnmounted(() => {
  if (logInterval) clearInterval(logInterval)
})
</script>

<style scoped>
.log-container {
  height: 500px;
  overflow-y: auto;
  background: #1e1e1e;
  padding: 10px;
  border-radius: 4px;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
}

.log-line {
  margin-bottom: 4px;
  display: flex;
  align-items: flex-start;
}

.log-time {
  color: #666;
  margin-right: 10px;
  flex-shrink: 0;
}

.log-level {
  padding: 2px 6px;
  border-radius: 2px;
  margin-right: 10px;
  flex-shrink: 0;
  text-transform: uppercase;
  font-size: 10px;
}

.log-level.info {
  background: #67c23a;
  color: #fff;
}

.log-level.warn {
  background: #e6a23c;
  color: #fff;
}

.log-level.error {
  background: #f56c6c;
  color: #fff;
}

.log-level.debug {
  background: #909399;
  color: #fff;
}

.log-message {
  color: #dcdcdc;
}

.no-logs {
  color: #666;
  text-align: center;
  padding: 20px;
}
</style>