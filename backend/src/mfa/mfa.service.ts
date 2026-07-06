import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { authenticator } from 'otplib';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';
import * as QRCode from 'qrcode';

@Injectable()
export class MfaService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly auditService: AuditService,
  ) {}

  async enableMfa(userId: number, ip?: string, userAgent?: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');
    if (user.mfaEnabled) throw new BadRequestException('MFA already enabled');

    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(user.email, 'SecureWallet', secret);
    const qrCode = await QRCode.toDataURL(otpauth);

    user.mfaSecret = secret;
    await this.userRepo.save(user);
    await this.auditService.log('MFA_SETUP_STARTED', `MFA setup started: ${user.email}`, user.uuid, user.email, ip, userAgent);

    return { secret, qrCode, message: 'Scan QR with Google Authenticator, then verify with /auth/mfa/verify-setup' };
  }

  async verifySetup(userId: number, totpCode: string, ip?: string, userAgent?: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');
    if (user.mfaEnabled) throw new BadRequestException('MFA already enabled');
    if (!user.mfaSecret) throw new BadRequestException('No MFA secret found. Call /auth/mfa/enable first');

    const isValid = authenticator.verify({ token: totpCode, secret: user.mfaSecret });
    if (!isValid) throw new BadRequestException('Invalid TOTP code. Make sure your authenticator app is synced');

    user.mfaEnabled = true;
    await this.userRepo.save(user);
    await this.auditService.log('MFA_ENABLED', `MFA enabled: ${user.email}`, user.uuid, user.email, ip, userAgent);

    return { message: 'MFA enabled successfully' };
  }

  async disableMfa(userId: number, ip?: string, userAgent?: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');
    if (!user.mfaEnabled) throw new BadRequestException('MFA not enabled');

    user.mfaSecret = null;
    user.mfaEnabled = false;
    await this.userRepo.save(user);
    await this.auditService.log('MFA_DISABLED', `MFA disabled: ${user.email}`, user.uuid, user.email, ip, userAgent);
    return { message: 'MFA disabled' };
  }
}
