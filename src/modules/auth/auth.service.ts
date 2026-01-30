import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model,Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { User, UserDocument } from '../user/schemas/user.schema';
import { SignInDto } from './dto/signin.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyDto } from './dto/verify.dto';
import { ForgotPasswordDto } from './dto/forgot.password.dto';
import { ResetPasswordDto } from './dto/reset.password.dto';
import { sendEmail } from '../../templates/email.template';
import { UserService } from '../user/user.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private usersService: UserService,
    private configService: ConfigService,
  ) {}

  /* ---------------- EMAIL CHECK ---------------- */
  async checkEmail(email: string) {
    // Validate email format first to prevent regex injection
    if (!this.isValidEmail(email)) {
      throw new BadRequestException('Invalid email format');
    }

    const user = await this.userModel.findOne({
      email: new RegExp(`^${this.escapeRegExp(email)}$`, 'i')
    });
    return {
      exists: !!user,
      hasPassword: !!user?.password,
      userId: user?._id,
      role:user?.role
    };
  }

  private isValidEmail(email: string): boolean {
    // Simple but effective email validation to prevent regex injection
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 254; // RFC 5321 limit
  }

  private escapeRegExp(string: string): string {
    // Escape special regex characters to prevent injection
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* ---------------- SIGNUP ---------------- */
  async signup(dto: SignInDto) {
    // Validate email format first
    if (!this.isValidEmail(dto.email)) {
      throw new BadRequestException('Invalid email format');
    }

    const existingUser = await this.userModel.findOne({
      email: new RegExp(`^${this.escapeRegExp(dto.email)}$`, 'i')
    });

    if (existingUser) {
      throw new BadRequestException('Email is already registered. Please use another email.');
    }

    const { password } = dto;
    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationCode = Math.floor(
      100000 + Math.random() * 900000,
    ).toString();

    const user = await this.usersService.create({
      ...dto,
      // role: role || 'jobseeker', // Default to jobseeker if no role specified
      password: hashedPassword,
      isPasswordSet: true,
      verificationCode,
    });

    await sendEmail(
      this.configService,
      user.email,
      'Email Verification',
      verificationCode,
      user.name,
    );

    return { email: user.email };
  }


  /* ---------------- LOGIN ---------------- */
  async login(dto: LoginDto) {
    // Validate email format first
    if (!this.isValidEmail(dto.email)) {
      throw new BadRequestException('Invalid email format');
    }

    const user = await this.userModel.findOne({
      email: new RegExp(`^${this.escapeRegExp(dto.email)}$`, 'i') // Case-insensitive match
    });
    if (!user || !user.password) {
      this.logger.warn(`Authentication failed for email: ${dto.email} - Invalid credentials`);
      throw new UnauthorizedException('Invalid credentials');
    }

    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) {
      this.logger.warn(`Authentication failed for email: ${dto.email} - Password mismatch`);
      throw new UnauthorizedException('Invalid credentials');
    }
      const token=this.createJwt(user);
    return{
      token:token,
      role:user.role
    }

  }

  /* ---------------- VERIFY EMAIL ---------------- */
  async verify(dto: VerifyDto) {
    // Validate email format first
    if (!this.isValidEmail(dto.email)) {
      throw new BadRequestException('Invalid email format');
    }

    // Find user with case-insensitive email match
    const user = await this.userModel.findOne({
      email: new RegExp(`^${this.escapeRegExp(dto.email)}$`, 'i') // Case-insensitive match
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.emailVerifiedAt) {
      throw new BadRequestException('User already verified');
    }

    if (user.verificationCode !== dto.code) {
      throw new BadRequestException('Invalid verification code');
    }

    user.emailVerifiedAt = new Date();
    user.verificationCode = 'null';
    await user.save();

    return this.createJwt(user);
  }

  /* ---------------- FORGOT PASSWORD ---------------- */
  async forgotPassword(dto: ForgotPasswordDto) {
    // Validate email format first
    if (!this.isValidEmail(dto.email)) {
      throw new BadRequestException('Invalid email format');
    }

    // Find user with case-insensitive email match
    const user = await this.userModel.findOne({
      email: new RegExp(`^${this.escapeRegExp(dto.email)}$`, 'i') // Case-insensitive match
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationCode = code;
    await user.save();

    await sendEmail(this.configService, user.email, 'Password Reset', code, user.name);

    return { email: user.email };
  }

  /* ---------------- RESET PASSWORD ---------------- */
  async resetPassword(dto: ResetPasswordDto) {
    // Validate email format first
    if (!this.isValidEmail(dto.email)) {
      throw new BadRequestException('Invalid email format');
    }

    // Find user with case-insensitive email match
    const user = await this.userModel.findOne({
      email: new RegExp(`^${this.escapeRegExp(dto.email)}$`, 'i') // Case-insensitive match
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.verificationCode !== dto.code) {
      throw new BadRequestException('Invalid verification code');
    }

    user.password = await bcrypt.hash(dto.newPassword, 10);
    user.verificationCode = 'null';
    user.isPasswordSet = true;
    await user.save();

    return { success: true };
  }

 //SET PASSWORD (GOOGLE USERS)
  async setPassword(userId: string, password: string) {
    const user = await this.userModel.findById( userId);
    if (!user) throw new Error('User not found');
    const hash = await bcrypt.hash(password, 10);
    await this.userModel.findByIdAndUpdate(userId, {
      password: hash,
      isPasswordSet: true,
    });
    return this.createJwt(user);
  }

  /* ---------------- SET ROLE ---------------- */
  async setRole(userId: string, role: 'jobseeker' | 'company') {
    await this.userModel.findByIdAndUpdate(userId, { role });
    return { success: true };
  }

  /* ---------------- GOOGLE AUTH ---------------- */
async googleAuth(googleUser: any) {
  const { email, name, googleId } = googleUser

  // Validate email format first
  if (!this.isValidEmail(email)) {
    throw new BadRequestException('Invalid email format');
  }

  // Find user with case-insensitive email match
  let user = await this.userModel.findOne({
    email: new RegExp(`^${this.escapeRegExp(email)}$`, 'i') // Case-insensitive match
  })

  // 🔁Email exists but not linked to Google → VERIFY
  if (user && !user.googleId) {
    const code = Math.floor(100000 + Math.random() * 900000).toString()

    user.verificationCode = code
    await user.save()

    await sendEmail(
      this.configService,
      user.email,
      'Email Verification',
      code,
      user.name,
    )

    return {
      verificationRequired: true,
      email: user.email,
    }
  }

  // Email linked to different Google account
  if (user && user.googleId && user.googleId !== googleId) {
    throw new UnauthorizedException(
      'This email is already linked with another Google account',
    )
  }

  //  Existing Google user
  if (user && user.googleId === googleId) {
    const token = this.createJwt(user)

    return {
      token,
      role: user.role,
    }
  }

  // New Google user
  user = await this.userModel.create({
    name,
    email,
    googleId,
    role: 'unassigned',
    isGoogleLinked: true,
    isPasswordSet: false,
  })

  const token = this.createJwt(user)

  return {
    token,
    role: user.role,
  }
}


  async verifyGoogleLink(email: string, code: string, googleId: string) {
    // Validate email format first
    if (!this.isValidEmail(email)) {
      throw new BadRequestException('Invalid email format');
    }

  // Find user with case-insensitive email match
  const user = await this.userModel.findOne({
    email: new RegExp(`^${this.escapeRegExp(email)}$`, 'i') // Case-insensitive match
  });

  if (!user) {
    throw new UnauthorizedException('User not found');
  }

  if (
    user.verificationCode !== code) {
    throw new UnauthorizedException('Invalid or expired code');
  }
  user.googleId = googleId;
  user.isGoogleLinked = true;
  user.verificationCode = "null";



  await user.save();

  return {
    token: this.createJwt(user),
    user,
    needsPasswordSetup: !user.isPasswordSet,
    role:user.role
  };
}


  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.userModel.findById(userId).select('+password');
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isMatch) {
      this.logger.warn(`Password change failed - Current password is incorrect for user: ${userId}`);
      throw new BadRequestException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;
    await user.save();

    this.logger.log(`Password changed successfully for user: ${userId}`);
    return true;
  }
   /* ---------------- RESEND CODE ---------------- */
 async resendCode(email: string, purpose: 'verification' | 'forgot_password') {
   // Validate email format first
   if (!this.isValidEmail(email)) {
     throw new BadRequestException('Invalid email format');
   }

   // Find user with case-insensitive email match
   const user = await this.userModel.findOne({
     email: new RegExp(`^${this.escapeRegExp(email)}$`, 'i') // Case-insensitive match
   });
   if (!user) {
     throw new BadRequestException('User not found');
   }

   // Generate a new verification code
   const code = Math.floor(100000 + Math.random() * 900000).toString();
   user.verificationCode = code;
   await user.save();
   // Send appropriate email based on purpose
   if (purpose === 'verification') {
     if (user.emailVerifiedAt) {
       throw new BadRequestException('User already verified');
     }
     await sendEmail(
       this.configService,
       user.email,
       'Email Verification',
       code,
       user.name,
     );
   } else if (purpose === 'forgot_password') {
     await sendEmail(this.configService, user.email, 'Password Reset', code, user.name);
   }
   return { email: user.email };
 }
  /* ---------------- JWT CREATION ---------------- */
  private createJwt(user: UserDocument) {
    return this.jwtService.sign({
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    });
  }
}
