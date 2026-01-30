import nodemailer from "nodemailer";
import { ConfigService } from "@nestjs/config";

// Initialize transporter using environment variables
export const createTransporter = (configService: ConfigService) => {
  return nodemailer.createTransport({
    service: configService.get<string>('EMAIL_SERVICE') || 'gmail',
    secure: configService.get<boolean>('EMAIL_SECURE') || false,
    auth: {
      user: configService.get<string>('EMAIL_USER'),
      pass: configService.get<string>('EMAIL_PASS'),
    },
  });
};



