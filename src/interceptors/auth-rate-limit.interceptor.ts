import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException } from '@nestjs/common';
import { Observable } from 'rxjs';
import rateLimit from 'express-rate-limit';

@Injectable()
export class AuthRateLimitInterceptor {
  private readonly authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs
    message: {
      success: false,
      message: 'Too many authentication attempts, please try again later.',
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    skipSuccessfulRequests: false,
  });

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();
    
    // Apply rate limiting only to authentication routes
    const url = request.url;
    if (url.includes('/auth/') || url.includes('/login') || url.includes('/signup') || url.includes('/verify') || url.includes('/forgot-password') || url.includes('/reset-password')) {
      return new Promise((resolve, reject) => {
        this.authLimiter(request, response, (err) => {
          if (err) {
            reject(new BadRequestException(err.message));
          } else {
            resolve(next.handle());
          }
        });
      }) as any as Observable<any>;
    }
    
    // Skip rate limiting for non-auth routes
    return next.handle();
  }
}