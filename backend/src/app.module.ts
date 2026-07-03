import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RefreshTokensModule } from './refresh-tokens/refresh-tokens.module';
import { WalletModule } from './wallet/wallet.module';
import { TransfersModule } from './transfers/transfers.module';
import { TransactionsModule } from './transactions/transactions.module';
import { AdminModule } from './admin/admin.module';
import { AuditModule } from './audit/audit.module';
import { CaptchaModule } from './captcha/captcha.module';
import { MfaModule } from './mfa/mfa.module';
import { User } from './users/entities/user.entity';
import { Wallet } from './wallet/entities/wallet.entity';
import { Transaction } from './transactions/entities/transaction.entity';
import { RefreshToken } from './refresh-tokens/entities/refresh-token.entity';
import { AuditLog } from './audit/entities/audit-log.entity';
import { CaptchaChallenge } from './captcha/entities/captcha-challenge.entity';
import { TransferConfirmation } from './transfer-confirmations/entities/transfer-confirmation.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule], inject: [ConfigService],
      useFactory: (cs: ConfigService) => ({
        type: 'postgres',
        host: cs.get<string>('DB_HOST', 'localhost'),
        port: cs.get<number>('DB_PORT', 5432),
        username: cs.get<string>('DB_USER', 'postgres'),
        password: cs.get<string>('DB_PASSWORD', 'postgres'),
        database: cs.get<string>('DB_NAME', 'securewallet'),
        entities: [User, Wallet, Transaction, RefreshToken, AuditLog, CaptchaChallenge, TransferConfirmation],
        synchronize: cs.get<string>('NODE_ENV') === 'development',
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    AuthModule, UsersModule, RefreshTokensModule, WalletModule,
    TransfersModule, TransactionsModule, AdminModule, AuditModule,
    CaptchaModule, MfaModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
