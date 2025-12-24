import { Document, Types } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Role } from '../auth/roles/role.enum';

export type UserDocument = User & Document;
@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, enum: Role, default: Role.JOBSEEKER })
  role: Role;

  @Prop()
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop()
  password?: string;
  
  @Prop()
  confirmPassword?: string;

  @Prop()
  emailVerifiedAt: Date;

  @Prop()
  verificationCode?: string;

  @Prop()
  phone: string;

  @Prop()
  location: string;

  @Prop({ enum: ['fresher', 'junior', 'mid', 'senior'] })
  experienceLevel: string;

  @Prop([String])
  preferredRoles: string[];

  @Prop([String])
  preferredIndustries: string[];

  @Prop([String])
  preferredLocations: string[];

  @Prop({ type: Object })
  preferredSalaryRange: {
    min: number;
    max: number;
    currency: string;
  };

  @Prop([{ type: Types.ObjectId, ref: 'Job' }])
  savedJobs: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'Resume' })
  primaryResumeId: Types.ObjectId;

  // @Prop({ type: Object })
  // notificationPreferences: {
  // emailJobMatches: boolean
  // emailReports: boolean
  // }

  @Prop({ default: true })
  isActive: boolean;
  @Prop()
  googleId?: string;
  @Prop()
  isPasswordSet?: boolean;
  @Prop()
  isGoogleLinked?: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
