import { Controller, Get, Patch, Param, Body, Query, UseGuards, DefaultValuePipe, ParseIntPipe, Req } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  async getUsers(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number) {
    return this.adminService.getUsers(page, Math.min(limit, 100));
  }

  @Patch('users/:uuid/block')
  async blockUser(@Param('uuid') uuid: string, @Body('block') block: boolean, @Req() req: Request) {
    return this.adminService.blockUser(uuid, block, req.ip, req.headers['user-agent']);
  }

  @Get('audit-logs')
  async getAuditLogs(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number) {
    return this.adminService.getAuditLogs(page, Math.min(limit, 200));
  }
}
