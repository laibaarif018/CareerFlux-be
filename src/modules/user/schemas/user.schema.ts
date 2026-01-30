import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Role } from '../../auth/roles/role.enum';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true })
export class User {
  @Prop({ type: String, enum: Role, default: Role.UNASSIGNED })
  role: Role;

  @Prop()
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop()
  password?: string;

  @Prop()
  emailVerifiedAt?: Date;

  @Prop()
  verificationCode?: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  googleId?: string;

  @Prop({ default: false })
  isPasswordSet: boolean;

  @Prop({ default: false })
  isGoogleLinked: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Add indexes for commonly queried fields
UserSchema.index({ email: 1 }); // For email lookups
UserSchema.index({ googleId: 1 }); // For Google authentication lookups
UserSchema.index({ role: 1 }); // For role-based queries
UserSchema.index({ isActive: 1 }); // For filtering active users
UserSchema.index({ emailVerifiedAt: 1 }); // For verification status queries
