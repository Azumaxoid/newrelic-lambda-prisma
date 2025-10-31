/**
 * Error handling utilities
 */

import { ErrorCode, ErrorResponse, LambdaResponse } from '../types';
import { Prisma } from '@prisma/client';

export class ErrorHandler {
  static handleDatabaseError(error: Error, correlationId: string): LambdaResponse {
    console.error('Database error:', error);

    let errorCode = ErrorCode.DATABASE_QUERY_ERROR;
    let statusCode = 500;
    let message = 'データベースエラーが発生しました';

    // Check for specific Prisma errors
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // Handle known Prisma errors
      if (error.code === 'P2002') {
        errorCode = ErrorCode.VALIDATION_ERROR;
        statusCode = 400;
        message = '一意制約違反が発生しました';
      } else if (error.code === 'P2025') {
        errorCode = ErrorCode.NOT_FOUND;
        statusCode = 404;
        message = 'レコードが見つかりませんでした';
      }
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      errorCode = ErrorCode.DATABASE_CONNECTION_ERROR;
      statusCode = 503;
      message = 'データベースに接続できませんでした';
    } else if (error instanceof Prisma.PrismaClientValidationError) {
      errorCode = ErrorCode.VALIDATION_ERROR;
      statusCode = 400;
      message = 'バリデーションエラーが発生しました';
    }

    const errorResponse: ErrorResponse = {
      error: {
        code: errorCode,
        message,
        correlationId,
        timestamp: new Date().toISOString(),
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      },
    };

    return {
      statusCode,
      headers: {
        'Content-Type': 'application/json',
        'correlation-id': correlationId,
      },
      body: JSON.stringify(errorResponse),
    };
  }

  static handleValidationError(
    message: string,
    correlationId: string,
    details?: unknown
  ): LambdaResponse {
    const errorResponse: ErrorResponse = {
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message,
        correlationId,
        timestamp: new Date().toISOString(),
        details,
      },
    };

    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'correlation-id': correlationId,
      },
      body: JSON.stringify(errorResponse),
    };
  }

  static handleNotFoundError(message: string, correlationId: string): LambdaResponse {
    const errorResponse: ErrorResponse = {
      error: {
        code: ErrorCode.NOT_FOUND,
        message,
        correlationId,
        timestamp: new Date().toISOString(),
      },
    };

    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json',
        'correlation-id': correlationId,
      },
      body: JSON.stringify(errorResponse),
    };
  }

  static handleGenericError(error: Error, correlationId: string): LambdaResponse {
    console.error('Unexpected error:', error);

    const errorResponse: ErrorResponse = {
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: '予期しないエラーが発生しました',
        correlationId,
        timestamp: new Date().toISOString(),
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      },
    };

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'correlation-id': correlationId,
      },
      body: JSON.stringify(errorResponse),
    };
  }

  static handleTimeoutError(correlationId: string): LambdaResponse {
    const errorResponse: ErrorResponse = {
      error: {
        code: ErrorCode.TIMEOUT_ERROR,
        message: 'リクエストがタイムアウトしました',
        correlationId,
        timestamp: new Date().toISOString(),
      },
    };

    return {
      statusCode: 504,
      headers: {
        'Content-Type': 'application/json',
        'correlation-id': correlationId,
      },
      body: JSON.stringify(errorResponse),
    };
  }
}
