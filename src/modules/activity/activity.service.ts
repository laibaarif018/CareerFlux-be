import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Activity } from './schema/activity.schema';
import { CreateActivityDto } from './dto/activity.dto';

@Injectable()
export class ActivityService {
  constructor(
    @InjectModel(Activity.name) private activityModel: Model<Activity>,
  ) {}

  // Log a new activity
  async logActivity(userId: string, dto: CreateActivityDto) {
    const activity = new this.activityModel({
      userId: new Types.ObjectId(userId),
      ...dto,
    });
    return activity.save();
  }

  // Get recent activities
  async getRecentActivities(userId: string, limit = 10) {
    return this.activityModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  // Optional: Get all activities for admin/analytics
  async getAllActivities() {
    return this.activityModel.find().sort({ createdAt: -1 }).lean();
  }
}
