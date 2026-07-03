import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
  ) {}

  async getUsers(page = 1, limit = 20) { return this.usersService.findAll(page, limit); }

  async blockUser(uuid: string, block: boolean, ip?: string, userAgent?: string) {
    const user = await this.usersService.blockUser(uuid, block);
    await this.auditService.log(block ? 'USER_BLOCKED' : 'USER_UNBLOCKED', `User ${block ? 'blocked' : 'unblocked'}: ${user.email}`, user.uuid, user.email, ip, userAgent);
    return { uuid: user.uuid, email: user.email, isBlocked: user.isBlocked };
  }

  async getAuditLogs(page = 1, limit = 50) { return this.auditService.findAll(page, limit); }
}
