import { Schema, Prop, SchemaFactory } from '@nestjs/mongoose';
import { Types, HydratedDocument } from 'mongoose';

export type CompanyDocument = HydratedDocument<Company>;

@Schema({ timestamps: true })
export class Company {
  @Prop({ type: Types.ObjectId, ref: 'User', unique: true, required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  companyName: string;

  @Prop()
  logoUrl: string;

  @Prop()
  websiteUrl: string;

  @Prop()
  industry: string;

  @Prop()
  companySize: string;

  @Prop()
  location: string;

  @Prop()
  description: string;

  @Prop()
  contactName: string;

  @Prop()
  contactNumber: string;

  @Prop()
  contactEmail: string;

  @Prop()
  isVerified: boolean;
}
export const CompanySchema = SchemaFactory.createForClass(Company);
