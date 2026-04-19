# API网关服务

## 快速开始

### 安装依赖
```bash
bun install
```

### 运行
```bash
bun run gateway.ts
# 或
bun run dev
```

### 配置
配置文件位于 `config/gateway.yaml`

## 主要功能
- JWT鉴权
- IP限流
- 服务代理转发
- 配置热更新
- 监控指标
- 日志记录

## 接口
- `GET /gateway/health` - 健康检查
- `GET /gateway/monitor` - 监控数据
- `GET /gateway/metrics` - Prometheus指标
- `GET /gateway/admin/config` - 获取配置
- `POST /gateway/admin/reload` - 重载配置