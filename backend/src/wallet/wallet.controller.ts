import { Controller, Get, Post, Body, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { WalletService } from './wallet.service';
import { TopUpDto } from './dto/topup.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  async getProfile(@CurrentUser() user: any) { return this.walletService.getProfile(user.id); }

  @Get('wallet')
  async getWallet(@CurrentUser() user: any) { return this.walletService.getWallet(user.id); }

  @Post('wallet/topup')
  async topUp(@CurrentUser() user: any, @Body() dto: TopUpDto, @Req() req: Request) {
    return this.walletService.topUp(user.id, dto.amount, req.ip, req.headers['user-agent']);
  }
}
