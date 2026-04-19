<template>
  <div class="config">
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span>网关配置</span>
          <el-button type="primary" @click="reloadConfig" :loading="reloading">
            重新加载配置
          </el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab">
        <el-tab-pane label="路由配置" name="routes">
          <el-table :data="config.routes" style="width: 100%">
            <el-table-column prop="path" label="路由路径" width="200" />
            <el-table-column prop="target" label="目标服务" width="250" />
            <el-table-column prop="auth" label="需要鉴权" width="100">
              <template #default="{ row }">
                <el-tag :type="row.auth ? 'success' : 'info'">
                  {{ row.auth ? '是' : '否' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="timeoutMs" label="超时时间(ms)" width="120" />
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="CORS配置" name="cors">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="允许Origin">
              {{ config.cors?.origin }}
            </el-descriptions-item>
            <el-descriptions-item label="允许方法">
              {{ config.cors?.methods?.join(', ') }}
            </el-descriptions-item>
            <el-descriptions-item label="允许Headers">
              {{ config.cors?.headers?.join(', ') }}
            </el-descriptions-item>
            <el-descriptions-item label="Credentials">
              {{ config.cors?.credentials ? '是' : '否' }}
            </el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>

        <el-tab-pane label="限流配置" name="rateLimit">
          <div class="rate-limit-section">
            <h4>全局限流</h4>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="最大请求">
                {{ config.rateLimit?.global?.max }}
              </el-descriptions-item>
              <el-descriptions-item label="时间窗口">
                {{ config.rateLimit?.global?.window }}
              </el-descriptions-item>
            </el-descriptions>

            <h4 style="margin-top: 20px">路由限流</h4>
            <el-table :data="config.rateLimit?.routes" style="width: 100%">
              <el-table-column prop="path" label="路由路径" width="250" />
              <el-table-column prop="max" label="最大请求数" width="150" />
              <el-table-column prop="window" label="时间窗口" width="150" />
            </el-table>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getConfig, reloadConfig as apiReloadConfig } from '../api/gateway'

const config = ref({
  routes: [],
  cors: {},
  rateLimit: { global: {}, routes: [] },
})

const activeTab = ref('routes')
const reloading = ref(false)

const fetchConfig = async () => {
  try {
    const response = await getConfig()
    config.value = response.data
  } catch (error) {
    ElMessage.error('获取配置失败')
  }
}

const reloadConfig = async () => {
  reloading.value = true
  try {
    await apiReloadConfig()
    ElMessage.success('配置重载成功')
    await fetchConfig()
  } catch (error) {
    ElMessage.error('配置重载失败')
  } finally {
    reloading.value = false
  }
}

onMounted(() => {
  fetchConfig()
})
</script>

<style scoped>
.rate-limit-section h4 {
  margin-bottom: 10px;
  color: #606266;
}
</style>