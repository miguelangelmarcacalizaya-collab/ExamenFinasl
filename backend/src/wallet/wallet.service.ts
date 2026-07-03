import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Wallet } from './entities/wallet.entity';
import { Transaction, TransactionType } from '../transactions/entities/transaction.entity';
import { AuditService } from '../audit/audit.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet) private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(Transaction) private readonly txRepo: Repository<Transaction>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async getProfile(userId: number) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      select: ['uuid', 'fullName', 'ci', 'email', 'phone', 'role', 'mfaEnabled', 'createdAt'],
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getWallet(userId: number) {
    const wallet = await this.walletRepo.findOne({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return { uuid: wallet.uuid, balance: wallet.balance };
  }

  async topUp(userId: number, amount: number, ip?: string, userAgent?: string) {
    if (amount <= 0) throw new BadRequestException('Amount must be > 0');
    const wallet = await this.walletRepo.findOne({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const locked = await qr.manager
        .createQueryBuilder(Wallet, 'w').setLock('pessimistic_write')
        .where('w.id = :id', { id: wallet.id }).getOne();
      if (!locked) throw new NotFoundException('Wallet not found');

      const before = Number(locked.balance);
      const after = before + Number(amount);
      await qr.manager.update(Wallet, locked.id, { balance: after });

      const tx = this.txRepo.create({
        userId, type: TransactionType.RECARGA, amount: Number(amount),
        balanceBefore: before, balanceAfter: after, description: 'Recarga de saldo',
      });
      await qr.manager.save(tx);
      await qr.commitTransaction();

      const user = await this.userRepo.findOne({ where: { id: userId } });
      await this.auditService.log('TOPUP', `Topup ${amount} Bs`, user?.uuid, user?.email, ip, userAgent);
      return { uuid: locked.uuid, balance: after, transaction: { uuid: tx.uuid, type: 'RECARGA', amount: Number(amount), balanceAfter: after } };
    } catch (e) {
      await qr.rollbackTransaction();
      throw e;
    } finally {
      await qr.release();
    }
  }
}
