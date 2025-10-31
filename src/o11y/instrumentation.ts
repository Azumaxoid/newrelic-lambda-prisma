// @ts-nocheck
/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */

/**
 * Prisma Instrumentation for New Relic
 *
 * This module registers custom instrumentation for Prisma with New Relic APM.
 * It hooks into Prisma's internal _executeRequest method to capture query metrics.
 *
 * IMPORTANT: This file must be loaded BEFORE @prisma/client is required anywhere.
 * Load via NODE_OPTIONS='--require /var/task/dist/o11y/instrumentation.js'
 */

import newrelic from 'newrelic';
import type { getPrismaClient } from '@prisma/client/runtime/index'

// Helper type to extract constructor return type
type ConstructorOf<T> = T extends new (...args: any[]) => infer V ? V : never

// 内部の型で export されていないため強引に作り出しています。
type InternalRequestParams = Parameters<
  ConstructorOf<ReturnType<typeof getPrismaClient>>['_request']
>[0]

console.log('[Prisma Instrumentation] Registering Prisma instrumentation with New Relic');

/**
 * Convert Prisma query parameters to SQL-like query string
 */
function buildSqlLikeQuery(params: InternalRequestParams): string {
  const action = params.action.toUpperCase()
  const model = params.model || 'Unknown'
  const queryArgs = params.args || {}

  switch (params.action) {
    case 'findMany':
    case 'findFirst':
    case 'findUnique':
      return buildSelectQuery(model, queryArgs)

    case 'count':
      return buildCountQuery(model, queryArgs)

    case 'create':
      return `INSERT INTO ${model} ${JSON.stringify(queryArgs.data)}`

    case 'update':
    case 'updateMany':
      return buildUpdateQuery(model, queryArgs)

    case 'delete':
    case 'deleteMany':
      return buildDeleteQuery(model, queryArgs)

    default:
      return `${action} ${model} ${JSON.stringify(queryArgs)}`
  }
}

/**
 * Build SELECT query string
 */
function buildSelectQuery(model: string, queryArgs: any): string {
  let query = `SELECT * FROM ${model}`

  if (queryArgs.where && Object.keys(queryArgs.where).length > 0) {
    query += ` WHERE ${buildWhereClause(queryArgs.where)}`
  }

  if (queryArgs.orderBy) {
    const orderBy = Object.entries(queryArgs.orderBy)
      .map(([key, value]) => `${key} ${String(value).toUpperCase()}`)
      .join(', ')
    query += ` ORDER BY ${orderBy}`
  }

  if (queryArgs.take) {
    query += ` LIMIT ${queryArgs.take}`
  }

  if (queryArgs.skip) {
    query += ` OFFSET ${queryArgs.skip}`
  }

  return query
}

/**
 * Build COUNT query string
 */
function buildCountQuery(model: string, queryArgs: any): string {
  let query = `SELECT COUNT(*) FROM ${model}`

  if (queryArgs.where && Object.keys(queryArgs.where).length > 0) {
    query += ` WHERE ${buildWhereClause(queryArgs.where)}`
  }

  return query
}

/**
 * Build UPDATE query string
 */
function buildUpdateQuery(model: string, queryArgs: any): string {
  let query = `UPDATE ${model} SET ${JSON.stringify(queryArgs.data)}`

  if (queryArgs.where && Object.keys(queryArgs.where).length > 0) {
    query += ` WHERE ${buildWhereClause(queryArgs.where)}`
  }

  return query
}

/**
 * Build DELETE query string
 */
function buildDeleteQuery(model: string, queryArgs: any): string {
  let query = `DELETE FROM ${model}`

  if (queryArgs.where && Object.keys(queryArgs.where).length > 0) {
    query += ` WHERE ${buildWhereClause(queryArgs.where)}`
  }

  return query
}

/**
 * Build WHERE clause string
 */
function buildWhereClause(where: any): string {
  return Object.entries(where)
    .map(([key, value]) => `${key} = ${JSON.stringify(value)}`)
    .join(' AND ')
}

/**
 * Register Prisma instrumentation with New Relic
 */
newrelic.instrumentDatastore('@prisma/client', (shim: any, prisma: any) => {
  console.log('[Prisma Instrumentation] Initializing Prisma instrumentation for New Relic');

  // Set the datastore name
  shim.setDatastore('Prisma')

  // Record all Prisma queries via _executeRequest
  shim.recordQuery(prisma.PrismaClient.prototype, '_executeRequest', {
    query: (
      _shim: any,
      _fn: any,
      _name: string,
      args: [InternalRequestParams],
    ) => {
      const params = args[0]
      const sqlLikeQuery = buildSqlLikeQuery(params)

      const query = {
        operation: params.action,
        query: sqlLikeQuery,
        collection: params.model,
      }

      console.log('[Prisma Instrumentation] Recording query:', {
        operation: query.operation,
        collection: query.collection,
        clientMethod: params.clientMethod,
        query: sqlLikeQuery,
      });

      return JSON.stringify(query)
    },
    record: true,
    promise: true,
  })

  // Set up query parser
  shim.setParser((query: string) => {
    const parsed = JSON.parse(query)
    console.log('[Prisma Instrumentation] Parsing query:', parsed);
    return parsed
  })

  console.log('[Prisma Instrumentation] Prisma instrumentation setup completed');
})
