import { Controller, Post, UseGuards, HttpCode, HttpStatus, Req } from '@nestjs/common';
import { Request } from 'express';
import { MfaService } from './mfa.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('auth')
export class MfaController {
  constructor(private readonly mfaService: MfaService) {}

  @Post('mfa/enable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async enableMfa(@CurrentUser() user: any, @Req() req: Request) {
    return this.mfaService.enableMfa(user.id, req.ip, req.headers['user-agent']);
  }

  @Post('mfa/disable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async disableMfa(@CurrentUser() user: any, @Req() req: Request) {
    return this.mfaService.disableMfa(user.id, req.ip, req.headers['user-agent']);
  }
}
