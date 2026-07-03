import { Controller, Post, Param, Body, Headers, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TransfersService } from './transfers.service';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { ConfirmTransferDto } from './dto/confirm-transfer.dto';

@Controller('transfers')
@UseGuards(JwtAuthGuard)
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  async create(@CurrentUser() user: any, @Body() dto: CreateTransferDto, @Headers('Idempotency-Key') key: string, @Req() req: Request) {
    if (!key) return { statusCode: 400, message: 'Idempotency-Key header required' };
    return this.transfersService.create(user.id, { destinatario: dto.destinatario, monto: dto.monto, descripcion: dto.descripcion, idempotencyKey: key }, req.ip, req.headers['user-agent']);
  }

  @Post(':uuid/confirm')
  @HttpCode(HttpStatus.OK)
  async confirm(@Param('uuid') uuid: string, @CurrentUser() user: any, @Body() dto: ConfirmTransferDto, @Req() req: Request) {
    return this.transfersService.confirm(uuid, user.id, dto.totpCode, req.ip, req.headers['user-agent']);
  }
}
