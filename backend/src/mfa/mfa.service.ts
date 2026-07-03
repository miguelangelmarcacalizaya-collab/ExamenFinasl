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
    await this.auditService.log('MFA_ENABLED', `MFA enabled: ${user.email}`, user.uuid, user.email, ip, userAgent);

    return { secret, qrCode, message: 'Scan QR with Google Authenticator' };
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
