import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { RefreshToken } from './entities/refresh-token.entity';

@Injectable()
export class RefreshTokensService {
  constructor(
    @InjectRepository(RefreshToken) private readonly repo: Repository<RefreshToken>,
  ) {}

  async create(userId: number, expiresInDays = 7): Promise<RefreshToken> {
    const token = this.repo.create({
      token: uuidv4(), userId, familyId: uuidv4(),
      expiresAt: new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000),
    });
    return this.repo.save(token);
  }

  async rotate(currentToken: string): Promise<RefreshToken> {
    const existing = await this.repo.findOne({ where: { token: currentToken } });
    if (!existing) throw new UnauthorizedException('Invalid refresh token');
    if (existing.isRevoked) throw new UnauthorizedException('Refresh token revoked');
    if (existing.isUsed) {
      await this.revokeFamily(existing.familyId);
      throw new UnauthorizedException('Refresh token reuse detected — all family tokens revoked');
    }
    if (existing.expiresAt < new Date()) throw new UnauthorizedException('Refresh token expired');

    await this.repo.update(existing.id, { isUsed: true });

    const newToken = this.repo.create({
      token: uuidv4(), userId: existing.userId, familyId: existing.familyId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    return this.repo.save(newToken);
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.repo.update({ familyId }, { isRevoked: true });
  }

  async revokeAllForUser(userId: number): Promise<void> {
    await this.repo.update({ userId, isRevoked: false }, { isRevoked: true });
  }
}
