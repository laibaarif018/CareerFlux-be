import { Controller, Get, Post, Body, Req, UseGuards } from '@nestjs/common';
import { ActivityService } from './activity.service';
import { CreateActivityDto } from './dto/activity.dto';
import { JwtAuthGuard } from '../auth/jwt/jwt.auth.gaurd';

@Controller('activity')
@UseGuards(JwtAuthGuard)
export class ActivityController {
  constructor(private activityService: ActivityService) {}

  // Log activity
  @Post()
  async logActivity(@Req() req, @Body() dto: CreateActivityDto) {
    const userId = req.user.sub;
    return this.activityService.logActivity(userId, dto);
  }

  // Fetch recent activities
  @Get('recent')
  async getRecentActivities(@Req() req) {
    const userId = req.user.sub;
    return this.activityService.getRecentActivities(userId);
  }
}
