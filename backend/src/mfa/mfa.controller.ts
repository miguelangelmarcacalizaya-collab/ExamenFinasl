import { Controller, Post, Body, UseGuards, HttpCode, HttpStatus, Req } from '@nestjs/common';
import { Request } from 'express';
import { IsString, Length, IsNotEmpty } from 'class-validator';
import { MfaService } from './mfa.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class VerifySetupDto {
  @IsString() @IsNotEmpty() @Length(6, 6)
  totpCode: string;
}

@Controller('auth')
export class MfaController {
  constructor(private readonly mfaService: MfaService) {}

  @Post('mfa/enable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async enableMfa(@CurrentUser() user: any, @Req() req: Request) {
    return this.mfaService.enableMfa(user.id, req.ip, req.headers['user-agent']);
  }

  @Post('mfa/verify-setup')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async verifySetup(@CurrentUser() user: any, @Body() dto: VerifySetupDto, @Req() req: Request) {
    return this.mfaService.verifySetup(user.id, dto.totpCode, req.ip, req.headers['user-agent']);
  }

  @Post('mfa/disable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async disableMfa(@CurrentUser() user: any, @Req() req: Request) {
    return this.mfaService.disableMfa(user.id, req.ip, req.headers['user-agent']);
  }
}
