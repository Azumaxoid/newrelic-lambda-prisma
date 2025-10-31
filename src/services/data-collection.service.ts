/**
 * Data Collection Service
 * Handles handson registration data retrieval from database
 */

import { PrismaClient } from '@prisma/client';
import {
  HandsonRegistrationModel,
  HandsonRegistrationResponse,
  DataCollectionOptions,
  DataCollectionResult,
} from '../types';
import { Logger } from '../utils/logger';

export class DataCollectionService {
  private prisma: PrismaClient;
  private logger: Logger;

  constructor(prisma: PrismaClient, logger: Logger) {
    this.prisma = prisma;
    this.logger = logger;
  }

  /**
   * Get handson registrations with pagination and filtering
   */
  async getHandsonRegistrations(options?: DataCollectionOptions): Promise<DataCollectionResult> {
    const startTime = Date.now();
    const limit = options?.limit || 100;
    const offset = options?.offset || 0;

    this.logger.info('Fetching handson registrations', {
      correlationId: '',
      operation: 'getHandsonRegistrations',
      limit,
      offset,
      filters: options?.filters,
    });

    try {
      // Build where clause
      const where: {
        couponCode?: string;
        email?: string;
        active?: boolean;
        upgraded?: boolean;
      } = {};

      if (options?.filters?.couponCode) {
        where.couponCode = options.filters.couponCode;
      }

      if (options?.filters?.email) {
        where.email = options.filters.email;
      }

      if (options?.filters?.active !== undefined) {
        where.active = options.filters.active;
      }

      if (options?.filters?.upgraded !== undefined) {
        where.upgraded = options.filters.upgraded;
      }

      // Execute queries in parallel
      const [data, total] = await Promise.all([
        this.prisma.handsonRegistration.findMany({
          where,
          take: limit,
          skip: offset,
          orderBy: {
            createdAt: 'desc',
          },
        }),
        this.prisma.handsonRegistration.count({ where }),
      ]);

      const executionTime = Date.now() - startTime;

      this.logger.info('Successfully fetched handson registrations', {
        correlationId: '',
        operation: 'getHandsonRegistrations',
        recordsCollected: data.length,
        executionTime,
      });

      // Transform data to response format
      const transformedData = data.map((registration) =>
        this.transformHandsonRegistration(registration)
      );

      return {
        data: transformedData,
        total,
        hasMore: offset + limit < total,
        limit,
        offset,
      };
    } catch (error) {
      this.logger.error('Failed to fetch handson registrations', error as Error, {
        correlationId: '',
        operation: 'getHandsonRegistrations',
      });
      throw error;
    }
  }

  /**
   * Get a single handson registration by ID
   */
  async getHandsonRegistrationById(id: number): Promise<HandsonRegistrationResponse | null> {
    const startTime = Date.now();

    this.logger.info('Fetching handson registration by ID', {
      correlationId: '',
      operation: 'getHandsonRegistrationById',
      id,
    });

    try {
      const registration = await this.prisma.handsonRegistration.findUnique({
        where: { id },
      });

      const executionTime = Date.now() - startTime;

      if (!registration) {
        this.logger.warn('Handson registration not found', {
          correlationId: '',
          operation: 'getHandsonRegistrationById',
          id,
          executionTime,
        });
        return null;
      }

      this.logger.info('Successfully fetched handson registration', {
        correlationId: '',
        operation: 'getHandsonRegistrationById',
        id,
        executionTime,
      });

      return this.transformHandsonRegistration(registration);
    } catch (error) {
      this.logger.error('Failed to fetch handson registration', error as Error, {
        correlationId: '',
        operation: 'getHandsonRegistrationById',
        id,
      });
      throw error;
    }
  }

  /**
   * Transform database model to API response format
   */
  private transformHandsonRegistration(
    registration: HandsonRegistrationModel
  ): HandsonRegistrationResponse {
    return {
      id: registration.id,
      couponCode: registration.couponCode,
      email: registration.email,
      rpmId: registration.rpmId,
      handsonEmail: registration.handsonEmail,
      upgraded: registration.upgraded,
      active: registration.active,
      createdAt: registration.createdAt.toISOString(),
    };
  }

  /**
   * Get statistics about handson registrations
   */
  async getStatistics(): Promise<{
    totalRegistrations: number;
    activeRegistrations: number;
    upgradedRegistrations: number;
    uniqueCoupons: number;
  }> {
    const startTime = Date.now();

    this.logger.info('Fetching handson registration statistics', {
      correlationId: '',
      operation: 'getStatistics',
    });

    try {
      const [totalRegistrations, activeRegistrations, upgradedRegistrations, uniqueCoupons] =
        await Promise.all([
          this.prisma.handsonRegistration.count(),
          this.prisma.handsonRegistration.count({ where: { active: true } }),
          this.prisma.handsonRegistration.count({ where: { upgraded: true } }),
          this.prisma.handsonRegistration
            .groupBy({
              by: ['couponCode'],
            })
            .then((groups) => groups.length),
        ]);

      const executionTime = Date.now() - startTime;

      this.logger.info('Successfully fetched statistics', {
        correlationId: '',
        operation: 'getStatistics',
        executionTime,
      });

      return {
        totalRegistrations,
        activeRegistrations,
        upgradedRegistrations,
        uniqueCoupons,
      };
    } catch (error) {
      this.logger.error('Failed to fetch statistics', error as Error, {
        correlationId: '',
        operation: 'getStatistics',
      });
      throw error;
    }
  }
}
