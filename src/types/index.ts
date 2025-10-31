/**
 * Type definitions for Handson Registration Data Collector
 */

import { HandsonRegistration } from '@prisma/client';

// Lambda Event Types
export interface LambdaEvent {
  queryStringParameters?: {
    limit?: string;
    offset?: string;
    couponCode?: string;
    email?: string;
    active?: string;
    upgraded?: string;
  };
  pathParameters?: {
    id?: string;
  };
  headers?: {
    'correlation-id'?: string;
    'x-correlation-id'?: string;
  };
  requestContext?: {
    requestId?: string;
  };
}

export interface LambdaResponse {
  statusCode: number;
  headers: {
    'Content-Type': string;
    'correlation-id': string;
  };
  body: string;
}

// Handson Registration Types
export type HandsonRegistrationModel = HandsonRegistration;

export interface HandsonRegistrationResponse {
  id: number;
  couponCode: string;
  email: string;
  rpmId: number;
  handsonEmail: string;
  upgraded: boolean;
  active: boolean;
  createdAt: string; // ISO 8601 format
}

// Data Collection Types
export interface DataCollectionOptions {
  limit?: number;
  offset?: number;
  filters?: {
    couponCode?: string;
    email?: string;
    active?: boolean;
    upgraded?: boolean;
  };
}

export interface DataCollectionResult {
  data: HandsonRegistrationResponse[];
  total: number;
  hasMore: boolean;
  limit: number;
  offset: number;
}

// Error Types
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    correlationId: string;
    timestamp: string;
    details?: unknown;
  };
}

export enum ErrorCode {
  DATABASE_CONNECTION_ERROR = 'DATABASE_CONNECTION_ERROR',
  DATABASE_QUERY_ERROR = 'DATABASE_QUERY_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

// Logging Types
export interface LogMetadata {
  correlationId: string;
  operation?: string;
  recordsCollected?: number;
  executionTime?: number;
  memoryUsed?: string;
  error?: Error;
  [key: string]: unknown;
}

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

// New Relic Types
export interface CustomMetrics {
  recordDataCollectionSuccess(count: number, duration: number): void;
  recordDataCollectionError(errorType: string): void;
  recordDatabaseQueryTime(queryType: string, duration: number): void;
}

export interface NewRelicConfig {
  enabled: boolean;
  licenseKey?: string;
  appName?: string;
}
