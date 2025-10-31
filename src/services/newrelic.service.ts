/**
 * New Relic Service
 * Handles custom instrumentation and metrics recording
 */

import { CustomMetrics } from '../types';
import { Logger } from '../utils/logger';

// New Relic types (loaded dynamically in Lambda environment)
interface NewRelicAPI {
  recordMetric(name: string, value: number): void;
  recordCustomEvent(eventType: string, attributes: Record<string, unknown>): void;
  noticeError(error: Error, customAttributes?: Record<string, unknown>): void;
  addCustomAttribute(key: string, value: string | number | boolean): void;
  setTransactionName(name: string): void;
}

export class NewRelicService implements CustomMetrics {
  private newrelic: NewRelicAPI | null = null;
  private logger: Logger;
  private enabled: boolean;

  constructor(logger: Logger) {
    this.logger = logger;
    this.enabled = process.env.NEW_RELIC_LICENSE_KEY ? true : false;

    if (this.enabled) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        this.newrelic = require('newrelic');
        this.logger.info('New Relic integration enabled', { correlationId: '' });
      } catch (error) {
        this.logger.warn('New Relic module not found, metrics will not be recorded', {
          correlationId: '',
          error: error as Error,
        });
        this.enabled = false;
      }
    } else {
      this.logger.info('New Relic integration disabled (no license key)', { correlationId: '' });
    }
  }

  /**
   * Record successful data collection
   */
  recordDataCollectionSuccess(count: number, duration: number): void {
    if (!this.enabled || !this.newrelic) return;

    try {
      // Record metrics
      this.newrelic.recordMetric('Custom/CourseSections/CollectionSuccess', 1);
      this.newrelic.recordMetric('Custom/CourseSections/RecordsCollected', count);
      this.newrelic.recordMetric('Custom/CourseSections/CollectionDuration', duration);

      // Record custom event
      this.newrelic.recordCustomEvent('CourseSectionCollection', {
        status: 'success',
        recordsCollected: count,
        durationMs: duration,
        timestamp: Date.now(),
      });

      this.logger.debug('Recorded data collection success metrics', {
        correlationId: '',
        count,
        duration,
      });
    } catch (error) {
      this.logger.warn('Failed to record New Relic metrics', {
        correlationId: '',
        error: error as Error,
      });
    }
  }

  /**
   * Record data collection error
   */
  recordDataCollectionError(errorType: string): void {
    if (!this.enabled || !this.newrelic) return;

    try {
      // Record metrics
      this.newrelic.recordMetric('Custom/CourseSections/CollectionError', 1);
      this.newrelic.recordMetric(`Custom/CourseSections/Error/${errorType}`, 1);

      // Record custom event
      this.newrelic.recordCustomEvent('CourseSectionCollection', {
        status: 'error',
        errorType,
        timestamp: Date.now(),
      });

      this.logger.debug('Recorded data collection error metrics', {
        correlationId: '',
        errorType,
      });
    } catch (error) {
      this.logger.warn('Failed to record New Relic error metrics', {
        correlationId: '',
        error: error as Error,
      });
    }
  }

  /**
   * Record database query time
   */
  recordDatabaseQueryTime(queryType: string, duration: number): void {
    if (!this.enabled || !this.newrelic) return;

    try {
      // Record metrics
      this.newrelic.recordMetric(`Custom/Database/Query/${queryType}/Duration`, duration);
      this.newrelic.recordMetric(`Custom/Database/Query/${queryType}/Count`, 1);

      // Record custom event
      this.newrelic.recordCustomEvent('DatabaseQuery', {
        queryType,
        durationMs: duration,
        timestamp: Date.now(),
      });

      this.logger.debug('Recorded database query metrics', {
        correlationId: '',
        queryType,
        duration,
      });
    } catch (error) {
      this.logger.warn('Failed to record database query metrics', {
        correlationId: '',
        error: error as Error,
      });
    }
  }

  /**
   * Record custom error
   */
  noticeError(error: Error, customAttributes?: Record<string, unknown>): void {
    if (!this.enabled || !this.newrelic) return;

    try {
      this.newrelic.noticeError(error, customAttributes);

      this.logger.debug('Recorded error to New Relic', {
        correlationId: '',
        error: error.message,
      });
    } catch (err) {
      this.logger.warn('Failed to record error to New Relic', {
        correlationId: '',
        error: err as Error,
      });
    }
  }

  /**
   * Add custom attribute to current transaction
   */
  addCustomAttribute(key: string, value: string | number | boolean): void {
    if (!this.enabled || !this.newrelic) return;

    try {
      this.newrelic.addCustomAttribute(key, value);
    } catch (error) {
      this.logger.warn('Failed to add custom attribute', {
        correlationId: '',
        error: error as Error,
      });
    }
  }

  /**
   * Set transaction name
   */
  setTransactionName(name: string): void {
    if (!this.enabled || !this.newrelic) return;

    try {
      this.newrelic.setTransactionName(name);
    } catch (error) {
      this.logger.warn('Failed to set transaction name', {
        correlationId: '',
        error: error as Error,
      });
    }
  }

  /**
   * Record Lambda cold start
   */
  recordColdStart(): void {
    if (!this.enabled || !this.newrelic) return;

    try {
      this.newrelic.recordMetric('Custom/Lambda/ColdStart', 1);
      this.newrelic.recordCustomEvent('LambdaColdStart', {
        timestamp: Date.now(),
      });

      this.logger.info('Recorded Lambda cold start', { correlationId: '' });
    } catch (error) {
      this.logger.warn('Failed to record cold start metrics', {
        correlationId: '',
        error: error as Error,
      });
    }
  }

  /**
   * Check if New Relic is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }
}
