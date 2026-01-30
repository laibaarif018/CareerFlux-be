import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    // Log the error details internally but don't expose them to the client
    this.logger.error(
      `Exception occurred: ${exception.constructor.name}`,
      exception.stack,
      'AllExceptionsFilter'
    );

    // Also log request details for debugging purposes
    this.logger.error(
      `Request details: ${request.method} ${request.url} - ${request.ip}`
    );

    // If it's an HttpException (BadRequest, NotFound, Unauthorized etc.)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();

      const message =
        typeof res === 'string'
          ? res
          : res['message'] || res;

      return response.status(status).json({
        statusCode: status,
        message: message,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    // For all other unhandled errors → 500
    // Log the full error details internally but return a generic response
    this.logger.error(`Unhandled exception:`, exception);

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      message: 'Internal server error',
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}

