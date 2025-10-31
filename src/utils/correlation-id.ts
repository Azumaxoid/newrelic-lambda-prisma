/**
 * Correlation ID generator and extractor
 */

import { LambdaEvent } from '../types';
import { randomUUID } from 'crypto';

export function getCorrelationId(event: LambdaEvent): string {
  // Try to get correlation ID from various sources
  const correlationId =
    event.headers?.['correlation-id'] ||
    event.headers?.['x-correlation-id'] ||
    event.requestContext?.requestId ||
    generateCorrelationId();

  return correlationId;
}

export function generateCorrelationId(): string {
  return `req-${randomUUID()}`;
}
