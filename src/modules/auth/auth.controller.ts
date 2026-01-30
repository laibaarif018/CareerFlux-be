import { ApiTags, ApiResponse } from '@nestjs/swagger';
import {
  Controller,
  Post,
  Body,
  Req,
  Res,
  UseGuards,
  HttpStatus,
  Put,
  Get,
  Logger
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { EmailCheckDto } from './dto/email.dto';
import { LoginDto } from './dto/login.dto';
import { SignInDto } from './dto/signin.dto';
import { JwtAuthGuard } from './jwt/jwt.auth.gaurd';
import { ForgotPasswordDto } from './dto/forgot.password.dto';
import { ResetPasswordDto } from './dto/reset.password.dto';
import { VerifyDto } from './dto/verify.dto';
import { AuthGuard } from '@nestjs/passport';
import { ChangePasswordDto } from './dto/change.password.dto';
import { ConnectGoogleDto } from './dto/connect.google';
import { ResendCodeDto } from './dto/resend-code.dto';
import { AuthRateLimitGuard } from '../../guards/auth-rate-limit.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  private getCookieOptions() {
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
    return {
      httpOnly: false,
      secure: isProduction,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7days
    };
  }
  // ------------------ EMAIL CHECK ------------------
  @Post('check-email')
  @UseGuards(AuthRateLimitGuard)
  @ApiResponse({ status: 200, description: 'Email check completed' })
  async checkEmail(@Body() dto: EmailCheckDto) {
    const result = await this.authService.checkEmail(dto.email);
    return {
      statusCode: HttpStatus.OK,
      message: 'Email check completed',
      payload: result,
    };
  }

  // ------------------ LOGIN ------------------
  @Post('login')
  @UseGuards(AuthRateLimitGuard)
  @ApiResponse({ status: 200, description: 'User logged in successfully' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = await this.authService.login(dto);

    res.cookie('access_token', token.token, this.getCookieOptions());

    return {
      statusCode: HttpStatus.OK,
      message: 'User logged in successfully',
      payload: {role: token.role},
    };
  }

  // ------------------ LOGOUT ------------------
  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    const { maxAge, ...clearOptions } = this.getCookieOptions();
    res.clearCookie('access_token', clearOptions);
    return {
      statusCode: HttpStatus.OK,
      message: 'Logged out successfully',
    };
  }

  // ------------------ SIGNUP ------------------
  @Post('signup')
  @UseGuards(AuthRateLimitGuard)
  async signup(@Body() dto: SignInDto) {
    const result = await this.authService.signup(dto);
    return {
      statusCode: HttpStatus.OK,
      message: 'User signed up successfully. Please verify your email.',
      payload: result,
    };
  }

  // ------------------ GOOGLE CALLBACK ------------------
  @Get('google')
  @UseGuards(AuthGuard('google'))
  @ApiResponse({
    status: 302,
    description: 'Redirect to Google for authentication',
  })
  async googleAuth() {}

 @Get('google/callback')
@UseGuards(AuthGuard('google'))
async googleCallback(@Req() req, @Res() res: Response) {
  const result = await this.authService.googleAuth(req.user)

  const FRONTEND_URL = 'http://localhost:3000'

  // Verification flow
  if (result.verificationRequired) {
    return res.redirect(
      `${FRONTEND_URL}/auth/oauth-callback?verificationRequired=true&email=${encodeURIComponent(
        result.email,
      )}`,
    )
  }

  // Authenticated user → set cookie
  res.cookie('access_token', result.token, this.getCookieOptions())

  return res.redirect(
    `${FRONTEND_URL}/auth/oauth-callback?role=${result.role}`,
  )
}


  @Put('set-role')
  @UseGuards(JwtAuthGuard)
  async setRole(@Req() req, @Body('role') role: 'jobseeker' | 'company') {
    return this.authService.setRole(req.user.sub, role);
  }

  @Post('set-password')
  //@UseGuards(JwtAuthGuard)
  async setPassword(
    //@Req() req,
    @Res({ passthrough: true }) res: Response,
    @Body() dto: { password: string; userId: string },
  ) {
    const token = await this.authService.setPassword(dto.userId, dto.password);
    res.cookie('access_token', token, this.getCookieOptions());
    return {
      statusCode: HttpStatus.OK,
      message: 'User logged in successfully',
    };
  }
  // In your auth.controller.ts
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() req) {
    return {
      statusCode: HttpStatus.OK,
      message: 'User retrieved successfully',
      payload: req.user,
    };
  }

  @Post('verify')
  @UseGuards(AuthRateLimitGuard)
  @ApiResponse({ status: 200, description: 'Verification successful' })
  @ApiResponse({ status: 400, description: 'Invalid verification code' })
  async verify(
    @Body() dto: VerifyDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = await this.authService.verify(dto);

    res.cookie('access_token', token, this.getCookieOptions());

    return {
      statusCode: HttpStatus.OK,
      message: 'Verification successful',
    };
  }
  @Post('forgot-password')
  @UseGuards(AuthRateLimitGuard)
  @ApiResponse({ status: 200, description: 'Password reset email sent' })
  @ApiResponse({ status: 400, description: 'Invalid email' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    const result = await this.authService.forgotPassword(dto);
    return {
      statusCode: HttpStatus.OK,
      message: 'Password reset email sent',
      payload: result,
    };
  }
  @Post('reset-password')
  @UseGuards(AuthRateLimitGuard)
  @ApiResponse({ status: 200, description: 'Password reset successful' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    const result = await this.authService.resetPassword(dto);
    return {
      statusCode: HttpStatus.OK,
      message: 'Password reset successful',
      payload: result,
    };
  }
  @Post('connect-google')
  @UseGuards(AuthRateLimitGuard)
  @ApiResponse({
    status: 200,
    description: 'CareerFlux account connected with google',
  })
  async connectGoogle(
    @Res({ passthrough: true }) res: Response,
    @Body() dto: ConnectGoogleDto,
  ) {
    const token = await this.authService.verifyGoogleLink(
      dto.email,
      dto.code,
      dto.googleId,
    );
    res.cookie('access_token', token.token, this.getCookieOptions());
    return {
      statusCode: HttpStatus.OK,
      message: 'Connected successfully',
    };
  }
  @UseGuards(JwtAuthGuard)
  @Post('change-password')

  async changePassword(@Req() req, @Body() dto: ChangePasswordDto) {
    await this.authService.changePassword(
      req.user.sub,
      dto.currentPassword,
      dto.newPassword,
    );

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

  @Post('resend-code')
  @UseGuards(AuthRateLimitGuard)
  @ApiResponse({ status: 200, description: 'Verification code resent successfully' })
  @ApiResponse({ status: 400, description: 'Invalid email or user already verified' })
  async resendCode(@Body() dto: ResendCodeDto) {
    const result = await this.authService.resendCode(dto.email, dto.purpose);
    return {
      statusCode: HttpStatus.OK,
      message: 'Verification code resent successfully',
      payload: result,
    };
  }
}
