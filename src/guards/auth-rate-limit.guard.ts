import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

interface RateLimitRecord {
  count: number;
  timestamp: number;
}

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly limits = new Map<string, RateLimitRecord>();
  private readonly WINDOW_MS = 15 * 60 * 1000; // 15 minutes
  private readonly MAX_REQUESTS = 5; // Max 5 requests per window

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const ip = this.getClientIp(request);
    
    // Only apply to auth routes
    const url = request.url;
    if (!this.isAuthRoute(url)) {
      return true;
    }

    const now = Date.now();
    const key = `${ip}:${Math.floor(now / this.WINDOW_MS)}`;

    const record = this.limits.get(key) || { count: 0, timestamp: now };
    
    if (record.timestamp + this.WINDOW_MS < now) {
      // Reset counter if window has passed
      record.count = 1;
      record.timestamp = now;
    } else {
      record.count++;
    }

    this.limits.set(key, record);

    if (record.count > this.MAX_REQUESTS) {
      throw new ForbiddenException({
        success: false,
        message: 'Too many authentication attempts, please try again later.',
      });
    }

    return true;
  }

  private getClientIp(request: any): string {
    return request.ip || 
           request.headers['x-forwarded-for'] || 
           request.headers['x-real-ip'] || 
           request.connection.remoteAddress || 
           request.socket.remoteAddress || 
           '';
  }

  private isAuthRoute(url: string): boolean {
    return url.includes('/auth/') || 
           url.includes('/login') || 
           url.includes('/signup') || 
           url.includes('/verify') || 
           url.includes('/forgot-password') || 
           url.includes('/reset-password') ||
           url.includes('/resend-code');
  }
}