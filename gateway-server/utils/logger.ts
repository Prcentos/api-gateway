import { mkdir, appendFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "node:http";

class Logger {
  private logDir: string;
  private level: string;
  private today: string;
  private logStream: any = null;

  constructor(options: { logDir: string; level: string; splitByDay: boolean }) {
    this.logDir = options.logDir || "/app/logs";
    this.level = options.level || "info";
    this.today = this.getDateStr();

    if (!existsSync(this.logDir)) {
      mkdir(this.logDir, { recursive: true }).catch(console.error);
    }
  }

  private getDateStr(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  private getTimeStr(): string {
    const now = new Date();
    return `${now.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}`;
  }

  private async ensureLogFile(): Promise<void> {
    const currentDate = this.getDateStr();
    if (currentDate !== this.today) {
      this.today = currentDate;
      this.logStream = null;
    }

    if (!this.logStream) {
      const logFile = join(this.logDir, `gateway-${this.today}.log`);
      this.logStream = logFile;
    }
  }

  private format(level: string, message: string, meta?: any): string {
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : "";
    return `[${this.getTimeStr()}] [${level.toUpperCase()}] ${message}${metaStr}\n`;
  }

  async write(level: string, message: string, meta?: any): Promise<void> {
    await this.ensureLogFile();

    const validLevels = ["debug", "info", "warn", "error"];
    const levelIndex = validLevels.indexOf(this.level);
    const msgLevelIndex = validLevels.indexOf(level);

    if (msgLevelIndex < levelIndex) return;

    const logLine = this.format(level, message, meta);
    const logFile = join(this.logDir, `gateway-${this.today}.log`);

    try {
      await appendFile(logFile, logLine, { flag: "a" });
    } catch (err) {
      console.error("Failed to write log:", err);
    }
  }

  info(message: string, meta?: any): void {
    this.write("info", message, meta);
  }

  warn(message: string, meta?: any): void {
    this.write("warn", message, meta);
  }

  error(message: string, meta?: any): void {
    this.write("error", message, meta);
  }

  debug(message: string, meta?: any): void {
    this.write("debug", message, meta);
  }
}

let logger: Logger | null = null;

export function initLogger(config: { logDir: string; level: string; splitByDay: boolean }): Logger {
  logger = new Logger(config);
  return logger;
}

export function getLogger(): Logger {
  if (!logger) {
    logger = new Logger({ logDir: "/app/logs", level: "info", splitByDay: true });
  }
  return logger;
}

export default { initLogger, getLogger };