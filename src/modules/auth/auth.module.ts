import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UserModule } from '../user/user.module';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt/jwt.strategy';
import { AuthController } from './auth.controller';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserService } from '../user/user.service';
import { GoogleStrategy } from './auth.google.strategy';
import { CompanyModule } from '../company/company.module';
import { ActivityModule } from '../activity/activity.module';

@Module({
  imports: [
    UserModule,
    PassportModule,
    JwtModule.registerAsync({
  imports: [ConfigModule],
  useFactory: (config: ConfigService) => ({
    secret: config.get<string>('JWT_SECRET'),
    signOptions: { expiresIn: '1d' },
  }),
  inject: [ConfigService],
}),CompanyModule,ActivityModule 
  ],
  providers: [AuthService, JwtStrategy, UserService, GoogleStrategy],
  controllers: [AuthController],

})
export class AuthModule {}
