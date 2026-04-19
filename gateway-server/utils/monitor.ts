interface MonitorData {
  totalRequests: number;
  successRequests: number;
  failedRequests: number;
  qps: number;
  avgResponseTime: number;
  startTime: number;
  requests: { timestamp: number; path: string; status: number; responseTime: number }[];
}

class Monitor {
  private data: MonitorData;
  private maxRequests: number;

  constructor() {
    this.data = {
      totalRequests: 0,
      successRequests: 0,
      failedRequests: 0,
      qps: 0,
      avgResponseTime: 0,
      startTime: Date.now(),
      requests: [],
    };
    this.maxRequests = 1000;
  }

  recordRequest(path: string, status: number, responseTime: number): void {
    const timestamp = Date.now();
    this.data.totalRequests++;

    if (status >= 200 && status < 300) {
      this.data.successRequests++;
    } else {
      this.data.failedRequests++;
    }

    const totalTime = this.data.requests.reduce((sum, r) => sum + r.responseTime, 0) + responseTime;
    this.data.avgResponseTime = totalTime / this.data.totalRequests;

    this.data.requests.push({ timestamp, path, status, responseTime });

    if (this.data.requests.length > this.maxRequests) {
      this.data.requests.shift();
    }

    this.calculateQPS();
  }

  private calculateQPS(): void {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const recentRequests = this.data.requests.filter((r) => r.timestamp >= oneMinuteAgo);
    this.data.qps = recentRequests.length;
  }

  getData(): MonitorData {
    return { ...this.data };
  }

  getMetrics(): string {
    const uptime = Math.floor((Date.now() - this.data.startTime) / 1000);
    return `# HELP gateway_total_requests Total number of requests
# TYPE gateway_total_requests counter
gateway_total_requests ${this.data.totalRequests}

# HELP gateway_success_requests Total number of successful requests
# TYPE gateway_success_requests counter
gateway_success_requests ${this.data.successRequests}

# HELP gateway_failed_requests Total number of failed requests
# TYPE gateway_failed_requests counter
gateway_failed_requests ${this.data.failedRequests}

# HELP gateway_qps Queries per second
# TYPE gateway_qps gauge
gateway_qps ${this.data.qps}

# HELP gateway_avg_response_time Average response time in milliseconds
# TYPE gateway_avg_response_time gauge
gateway_avg_response_time ${this.data.avgResponseTime.toFixed(2)}

# HELP gateway_uptime Gateway uptime in seconds
# TYPE gateway_uptime gauge
gateway_uptime ${uptime}
`;
  }

  reset(): void {
    this.data = {
      totalRequests: 0,
      successRequests: 0,
      failedRequests: 0,
      qps: 0,
      avgResponseTime: 0,
      startTime: Date.now(),
      requests: [],
    };
  }
}

let monitor: Monitor | null = null;

export function initMonitor(): Monitor {
  monitor = new Monitor();
  return monitor;
}

export function getMonitor(): Monitor {
  if (!monitor) {
    monitor = new Monitor();
  }
  return monitor;
}

export default { initMonitor, getMonitor };