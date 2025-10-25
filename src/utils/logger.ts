/**
 * Logger utility for consistent console output
 */

export enum LogLevel {
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

/**
 * Log an info message
 */
export function info(message: string, ...args: unknown[]): void {
  console.log(`[INFO] ${message}`, ...args);
}

/**
 * Log a warning message
 */
export function warn(message: string, ...args: unknown[]): void {
  console.warn(`[WARN] ${message}`, ...args);
}

/**
 * Log an error message
 */
export function error(message: string, ...args: unknown[]): void {
  console.error(`[ERROR] ${message}`, ...args);
}

/**
 * Log a success message
 */
export function success(message: string, ...args: unknown[]): void {
  console.log(`[SUCCESS] ${message}`, ...args);
}

/**
 * Log with a specific level
 */
export function log(level: LogLevel, message: string, ...args: unknown[]): void {
  switch (level) {
    case LogLevel.INFO:
      info(message, ...args);
      break;
    case LogLevel.WARN:
      warn(message, ...args);
      break;
    case LogLevel.ERROR:
      error(message, ...args);
      break;
  }
}
