/**
 * AWS Lambda Handler for Handson Registration Data Collector
 * Main entry point for the Lambda function
 */

// NOTE: Instrumentation is loaded via NODE_OPTIONS='--require /var/task/dist/o11y/instrumentation.js'
// This ensures it runs before any other modules are loaded

import { LambdaEvent, LambdaResponse, DataCollectionOptions } from '../types';
import { DataCollectionService } from '../services/data-collection.service';
import { NewRelicService } from '../services/newrelic.service';
import { Logger } from '../utils/logger';
import { ErrorHandler } from '../utils/error-handler';
import { getCorrelationId } from '../utils/correlation-id';
import { getPrismaClient } from '../utils/prisma';

// Track if this is a cold start
let isColdStart = true;

/**
 * Main Lambda handler function
 * Handles handson registration data collection requests
 */
export const handler = async (event: LambdaEvent): Promise<LambdaResponse> => {
  const startTime = Date.now();
  const correlationId = getCorrelationId(event);
  const logger = new Logger(correlationId);

  // Initialize New Relic service
  const newRelicService = new NewRelicService(logger);

  // Record cold start
  if (isColdStart) {
    logger.info('Lambda cold start detected', { correlationId });
    newRelicService.recordColdStart();
    isColdStart = false;
  }

  // Set transaction name and add correlation ID
  newRelicService.setTransactionName('HandsonRegistrationDataCollection');
  newRelicService.addCustomAttribute('correlationId', correlationId);

  logger.info('Lambda invocation started', {
    correlationId,
    event: {
      queryStringParameters: event.queryStringParameters,
      pathParameters: event.pathParameters,
    },
  });

  try {
    // Initialize Prisma client
    const prisma = getPrismaClient();
    const dataCollectionService = new DataCollectionService(prisma, logger);

    // Determine operation type based on path parameters
    const registrationId = event.pathParameters?.id;

    if (registrationId) {
      // Get single handson registration by ID
      return await handleGetRegistrationById(
        parseInt(registrationId, 10),
        dataCollectionService,
        newRelicService,
        logger,
        correlationId,
        startTime
      );
    } else {
      // Get multiple handson registrations with pagination
      return await handleGetRegistrations(
        event,
        dataCollectionService,
        newRelicService,
        logger,
        correlationId,
        startTime
      );
    }
  } catch (error) {
    logger.error('Unexpected error in Lambda handler', error as Error, { correlationId });

    // Record error metrics
    newRelicService.recordDataCollectionError((error as Error).name);
    newRelicService.noticeError(error as Error, { correlationId });

    // Return error response
    return ErrorHandler.handleDatabaseError(error as Error, correlationId);
  }
};

/**
 * Handle get registrations request (list with pagination)
 */
async function handleGetRegistrations(
  event: LambdaEvent,
  dataCollectionService: DataCollectionService,
  newRelicService: NewRelicService,
  logger: Logger,
  correlationId: string,
  startTime: number
): Promise<LambdaResponse> {
  // Parse query parameters
  const options: DataCollectionOptions = {
    limit: event.queryStringParameters?.limit
      ? parseInt(event.queryStringParameters.limit, 10)
      : 100,
    offset: event.queryStringParameters?.offset
      ? parseInt(event.queryStringParameters.offset, 10)
      : 0,
    filters: {},
  };

  // Validate pagination parameters
  if (options.limit && (options.limit < 1 || options.limit > 1000)) {
    return ErrorHandler.handleValidationError(
      'limit must be between 1 and 1000',
      correlationId,
      { limit: options.limit }
    );
  }

  if (options.offset && options.offset < 0) {
    return ErrorHandler.handleValidationError('offset must be non-negative', correlationId, {
      offset: options.offset,
    });
  }

  // Parse filters
  if (event.queryStringParameters?.couponCode) {
    options.filters!.couponCode = event.queryStringParameters.couponCode;
  }

  if (event.queryStringParameters?.email) {
    options.filters!.email = event.queryStringParameters.email;
  }

  if (event.queryStringParameters?.active !== undefined) {
    options.filters!.active = event.queryStringParameters.active === 'true';
  }

  if (event.queryStringParameters?.upgraded !== undefined) {
    options.filters!.upgraded = event.queryStringParameters.upgraded === 'true';
  }

  logger.info('Fetching handson registrations', {
    correlationId,
    options,
  });

  try {
    // Fetch data
    const queryStartTime = Date.now();
    const result = await dataCollectionService.getHandsonRegistrations(options);
    const queryDuration = Date.now() - queryStartTime;

    // Record metrics
    newRelicService.recordDatabaseQueryTime('getHandsonRegistrations', queryDuration);
    newRelicService.recordDataCollectionSuccess(result.data.length, Date.now() - startTime);

    logger.info('Successfully fetched handson registrations', {
      correlationId,
      recordsCollected: result.data.length,
      executionTime: Date.now() - startTime,
    });

    // Return success response with count only (no data)
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'correlation-id': correlationId,
      },
      body: JSON.stringify({
        total: result.total,
        collected: result.data.length,
        hasMore: result.hasMore,
        limit: result.limit,
        offset: result.offset,
      }),
    };
  } catch (error) {
    logger.error('Failed to fetch handson registrations', error as Error, { correlationId });
    newRelicService.recordDataCollectionError((error as Error).name);
    newRelicService.noticeError(error as Error, {
      correlationId,
      operation: 'getHandsonRegistrations',
    });
    return ErrorHandler.handleDatabaseError(error as Error, correlationId);
  }
}

/**
 * Handle get registration by ID request
 */
async function handleGetRegistrationById(
  id: number,
  dataCollectionService: DataCollectionService,
  newRelicService: NewRelicService,
  logger: Logger,
  correlationId: string,
  startTime: number
): Promise<LambdaResponse> {
  // Validate ID
  if (isNaN(id) || id < 1) {
    return ErrorHandler.handleValidationError('Invalid registration ID', correlationId, { id });
  }

  logger.info('Fetching handson registration by ID', {
    correlationId,
    id,
  });

  try {
    // Fetch data
    const queryStartTime = Date.now();
    const registration = await dataCollectionService.getHandsonRegistrationById(id);
    const queryDuration = Date.now() - queryStartTime;

    // Record metrics
    newRelicService.recordDatabaseQueryTime('getHandsonRegistrationById', queryDuration);

    if (!registration) {
      logger.warn('Handson registration not found', { correlationId, id });
      return ErrorHandler.handleNotFoundError(
        `Handson registration with ID ${id} not found`,
        correlationId
      );
    }

    newRelicService.recordDataCollectionSuccess(1, Date.now() - startTime);

    logger.info('Successfully fetched handson registration', {
      correlationId,
      id,
      executionTime: Date.now() - startTime,
    });

    // Return success response with found status only (no data)
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'correlation-id': correlationId,
      },
      body: JSON.stringify({
        found: true,
        id: id,
      }),
    };
  } catch (error) {
    logger.error('Failed to fetch handson registration', error as Error, { correlationId, id });
    newRelicService.recordDataCollectionError((error as Error).name);
    newRelicService.noticeError(error as Error, {
      correlationId,
      operation: 'getHandsonRegistrationById',
      id,
    });
    return ErrorHandler.handleDatabaseError(error as Error, correlationId);
  }
}
