import { Injectable, UnauthorizedException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { UsersService } from '../users/users.service';
import { RefreshTokensService } from '../refresh-tokens/refresh-tokens.service';
import { AuditService } from '../audit/audit.service';
import { CaptchaService } from '../captcha/captcha.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  private readonly mfaTickets = new Map<string, { userId: number; expiresAt: Date }>();

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly refreshTokensService: RefreshTokensService,
    private readonly auditService: AuditService,
    private readonly captchaService: CaptchaService,
  ) {}

  async register(data: { fullName: string; ci: string; email: string; phone: string; password: string; captchaId: string; captchaAnswer: string; ip?: string; userAgent?: string }) {
    const valid = await this.captchaService.verifyChallenge(data.captchaId, data.captchaAnswer);
    if (!valid) throw new BadRequestException('Invalid captcha answer');

    const user = await this.usersService.createUser(data);
    await this.auditService.log('REGISTER', `User registered: ${data.email}`, user.uuid, user.email, data.ip, data.userAgent);
    return { uuid: user.uuid, fullName: user.fullName, email: user.email };
  }

  async login(email: string, password: string, ip?: string, userAgent?: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      await this.auditService.log('LOGIN_FAILED', `Failed login: ${email}`, undefined, email, ip, userAgent);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.isBlocked) {
      if (user.blockedUntil && user.blockedUntil > new Date()) {
        throw new ForbiddenException(`Account blocked. Try again in ${Math.ceil((user.blockedUntil.getTime() - Date.now()) / 60000)} min`);
      }
      await this.usersService.resetFailedAttempts(user.id);
    }

    const valid = await this.usersService.validatePassword(password, user.passwordHash);
    if (!valid) {
      await this.usersService.incrementFailedAttempts(user.id);
      await this.auditService.log('LOGIN_FAILED', `Wrong password: ${email}`, user.uuid, user.email, ip, userAgent);
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.usersService.resetFailedAttempts(user.id);

    if (user.mfaEnabled) {
      const ticket = uuidv4();
      this.mfaTickets.set(ticket, { userId: user.id, expiresAt: new Date(Date.now() + 5 * 60 * 1000) });
      await this.auditService.log('MFA_CHALLENGE', `MFA required for: ${email}`, user.uuid, user.email, ip, userAgent);
      return { requiresMfa: true, mfaTicket: ticket };
    }

    return this.generateTokens(user, ip, userAgent);
  }

  async verifyMfa(mfaTicket: string, totpCode: string, ip?: string, userAgent?: string) {
    const ticket = this.mfaTickets.get(mfaTicket);
    if (!ticket || ticket.expiresAt < new Date()) {
      this.mfaTickets.delete(mfaTicket);
      throw new BadRequestException('Invalid or expired MFA ticket');
    }

    const user = await this.usersService.findById(ticket.userId);
    if (!user) throw new UnauthorizedException('User not found');

    const { authenticator } = require('otplib');
    if (!authenticator.verify({ token: totpCode, secret: user.mfaSecret })) {
      await this.auditService.log('MFA_FAILED', `Invalid TOTP: ${user.email}`, user.uuid, user.email, ip, userAgent);
      throw new BadRequestException('Invalid TOTP code');
    }

    this.mfaTickets.delete(mfaTicket);
    return this.generateTokens(user, ip, userAgent);
  }

  async refresh(refreshToken: string, ip?: string, userAgent?: string) {
    try {
      const newToken = await this.refreshTokensService.rotate(refreshToken);
      const user = await this.usersService.findById(newToken.userId);
      if (!user) throw new UnauthorizedException('User not found');
      const tokens = await this.generateTokens(user, ip, userAgent);
      tokens.refreshToken = newToken.token;
      return tokens;
    } catch (error) {
      if (error instanceof UnauthorizedException && error.message.includes('reuse detected')) {
        await this.auditService.log('TOKEN_REUSE_DETECTED', 'Refresh token reuse', undefined, undefined, ip, userAgent);
      }
      throw error;
    }
  }

  async logout(userId: number, ip?: string, userAgent?: string) {
    await this.refreshTokensService.revokeAllForUser(userId);
    const user = await this.usersService.findById(userId);
    if (user) await this.auditService.log('LOGOUT', `Logged out: ${user.email}`, user.uuid, user.email, ip, userAgent);
  }

  private async generateTokens(user: User, ip?: string, userAgent?: string) {
    const payload = { sub: user.id, uuid: user.uuid, email: user.email, role: user.role };
    const accessToken = this.jwtService.sign(payload as any, {
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION', '15m') as any,
    });
    const refreshToken = await this.refreshTokensService.create(user.id);
    await this.auditService.log('LOGIN_SUCCESS', `Login: ${user.email}`, user.uuid, user.email, ip, userAgent);
    return {
      accessToken,
      refreshToken: refreshToken.token,
      expiresIn: 900,
      user: { uuid: user.uuid, fullName: user.fullName, email: user.email, role: user.role, mfaEnabled: user.mfaEnabled },
    };
  }
}
