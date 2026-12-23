import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';

/**
 * Normalizes every error into a consistent JSON envelope and prevents leaking
 * stack traces or internal details to clients.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const body = exception instanceof HttpException ? exception.getResponse() : undefined;

    let message: string | string[] =
      exception instanceof Error ? exception.message : 'Internal server error';
    let error = 'InternalServerError';

    if (body && typeof body === 'object') {
      const b = body as { message?: string | string[]; error?: string };
      if (b.message) message = b.message;
      if (b.error) error = b.error;
    }

    if (status >= 500) {
      // Do not disclose internal details on server errors.
      message = 'Internal server error';
    }

    response.status(status).json({
      statusCode: status,
      message,
      error,
      path: ctx.getRequest<{ url?: string }>().url,
      timestamp: new Date().toISOString(),
    });
  }
}
