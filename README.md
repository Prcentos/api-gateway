# Bun + Elysia API Gateway

基于 Bun + Elysia 构建的高性能API网关，为微服务架构提供统一的入口服务。

## 项目架构

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   前端管理后台   │     │  API网关核心服务  │     │  后端微服务集群  │
│  Vue3+Vite+EP   │────▶│ Bun+Elysia       │────▶│ User/Order/Pay  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                             │    │
           ┌─────────────────┘    └─────────────────┐
           │                                          │
   ┌───────────────┐                          ┌───────────────┐
   │  K8s容器编排  │                          │  监控日志体系  │
   │ Deployment/  │                          │ Prometheus+ │
   │ Service/HPA  │                          │ Grafana+日志 │
   └───────────────┘                          └───────────────┘
```

## 项目结构

```
├── gateway-server/        # 后端网关服务 (Bun + Elysia)
├── gateway-admin/        # 前端管理后台 (Vue3 + Element Plus)
└── k8s/              # Kubernetes部署配置
```

## 核心技术栈

### 后端网关
- **运行时**: Bun (高性能JavaScript运行时)
- **框架**: Elysia (Bun专属高性能Web框架)
- **核心功能**: JWT鉴权、IP限流、服务代理、配置热更新、监控日志

### 前端管理后台
- **框架**: Vue3.4+ (Composition API)
- **构建工具**: Vite5
- **UI组件**: Element Plus

### 部署运维
- **容器化**: Docker
- **编排**: Kubernetes
- **监控**: Prometheus + Grafana

## 快速开始

### 前置要求
- Bun >= 1.0
- Node.js >= 18 (用于前端构建)
- Docker & Kubernetes (生产部署)

### 后端网关

```bash
cd gateway-server
bun install
bun run gateway.ts
```

### 前端管理后台

```bash
cd gateway-admin
bun install
bun run dev
```

### K8s部署

```bash
cd k8s
chmod +x apply.sh
./apply.sh
```

## 功能特性

- JWT鉴权
- IP限流
- 服务代理
- 配置热更新
- 监控指标
- 日志记录

## License

MIT