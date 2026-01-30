import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../auth.service';
import { UserService } from '../../../user/user.service';
import { User } from '../../../../user/schemas/user.schema';

describe('AuthService', () => {
  let service: AuthService;
  let userModel: Model<User>;
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockUser = {
    _id: 'some-id',
    email: 'test@example.com',
    password: 'hashed-password',
    role: 'jobseeker',
    emailVerifiedAt: new Date(),
    verificationCode: '123456',
    isActive: true,
    isPasswordSet: true,
    isGoogleLinked: false,
  };

  const mockUserModel = {
    findOne: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  };

  const mockUserService = {
    create: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-token'),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getModelToken(User.name),
          useValue: mockUserModel,
        },
        {
          provide: UserService,
          useValue: mockUserService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userModel = module.get<Model<User>>(getModelToken(User.name));
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should throw BadRequestException for invalid email format', async () => {
      const invalidEmail = 'invalid-email';
      const loginDto = { email: invalidEmail, password: 'password123' };

      await expect(service.login(loginDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      const loginDto = { email: 'nonexistent@example.com', password: 'password123' };
      mockUserModel.findOne.mockResolvedValueOnce(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      const loginDto = { email: 'test@example.com', password: 'wrongpassword' };
      mockUserModel.findOne.mockResolvedValueOnce(mockUser);
      jest.spyOn(bcrypt, 'compare').mockResolvedValueOnce(false);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should return token and role for valid credentials', async () => {
      const loginDto = { email: 'test@example.com', password: 'correctpassword' };
      mockUserModel.findOne.mockResolvedValueOnce(mockUser);
      jest.spyOn(bcrypt, 'compare').mockResolvedValueOnce(true);

      const result = await service.login(loginDto);

      expect(result).toEqual({
        token: 'mock-token',
        role: 'jobseeker',
      });
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: mockUser._id.toString(),
        email: mockUser.email,
        name: mockUser.name,
        role: mockUser.role,
      });
    });
  });

  describe('checkEmail', () => {
    it('should return user existence info', async () => {
      mockUserModel.findOne.mockResolvedValueOnce(mockUser);

      const result = await service.checkEmail('test@example.com');

      expect(result).toEqual({
        exists: true,
        hasPassword: true,
        userId: mockUser._id,
        role: mockUser.role,
      });
    });

    it('should return false when user does not exist', async () => {
      mockUserModel.findOne.mockResolvedValueOnce(null);

      const result = await service.checkEmail('nonexistent@example.com');

      expect(result).toEqual({
        exists: false,
        hasPassword: false,
        userId: undefined,
        role: undefined,
      });
    });
  });

  describe('isValidEmail', () => {
    it('should return true for valid email', () => {
      expect((service as any).isValidEmail('test@example.com')).toBe(true);
    });

    it('should return false for invalid email', () => {
      expect((service as any).isValidEmail('invalid-email')).toBe(false);
      expect((service as any).isValidEmail('')).toBe(false);
    });
  });

  describe('escapeRegExp', () => {
    it('should escape special regex characters', () => {
      expect((service as any).escapeRegExp('test.email+tag@example.com')).toBe('test\\.email\\+tag@example\\.com');
    });
  });
});