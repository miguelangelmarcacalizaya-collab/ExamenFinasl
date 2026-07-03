import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog) private readonly repo: Repository<AuditLog>,
  ) {}

  async log(action: string, details: string, userUuid?: string, userEmail?: string, ip?: string, userAgent?: string): Promise<void> {
    await this.repo.save(this.repo.create({ action, details, userUuid, userEmail, ip, userAgent }));
  }

  async findAll(page = 1, limit = 50): Promise<{ logs: AuditLog[]; total: number }> {
    const [logs, total] = await this.repo.findAndCount({
      skip: (page - 1) * limit, take: limit, order: { createdAt: 'DESC' },
    });
    return { logs, total };
  }
}
