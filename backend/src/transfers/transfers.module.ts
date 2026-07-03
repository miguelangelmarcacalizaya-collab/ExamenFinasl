import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wallet } from '../wallet/entities/wallet.entity';
import { Transaction } from '../transactions/entities/transaction.entity';
import { TransferConfirmation } from '../transfer-confirmations/entities/transfer-confirmation.entity';
import { User } from '../users/entities/user.entity';
import { TransfersController } from './transfers.controller';
import { TransfersService } from './transfers.service';
import { UsersModule } from '../users/users.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TypeOrmModule.forFeature([Wallet, Transaction, TransferConfirmation, User]), UsersModule, AuditModule],
  controllers: [TransfersController],
  providers: [TransfersService],
})
export class TransfersModule {}
