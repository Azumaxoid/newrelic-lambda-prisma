/**
 * Structured logging utility
 */

import { LogLevel, LogMetadata } from '../types';

export class Logger {
  private correlationId: string;

  constructor(correlationId: string) {
    this.correlationId = correlationId;
  }

  private log(level: LogLevel, message: string, metadata?: LogMetadata): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      correlationId: metadata?.correlationId || this.correlationId,
      message,
      metadata,
    };

    // In Lambda, console.log writes to CloudWatch Logs
    console.log(JSON.stringify(logEntry));
  }

  debug(message: string, metadata?: Omit<LogMetadata, 'correlationId'>): void {
    this.log(LogLevel.DEBUG, message, { ...metadata, correlationId: this.correlationId });
  }

  info(message: string, metadata?: Omit<LogMetadata, 'correlationId'>): void {
    this.log(LogLevel.INFO, message, { ...metadata, correlationId: this.correlationId });
  }

  warn(message: string, metadata?: Omit<LogMetadata, 'correlationId'>): void {
    this.log(LogLevel.WARN, message, { ...metadata, correlationId: this.correlationId });
  }

  error(message: string, error?: Error, metadata?: Omit<LogMetadata, 'correlationId'>): void {
    this.log(LogLevel.ERROR, message, {
      ...metadata,
      correlationId: this.correlationId,
      error: error
        ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          }
        : undefined,
    });
  }
}
