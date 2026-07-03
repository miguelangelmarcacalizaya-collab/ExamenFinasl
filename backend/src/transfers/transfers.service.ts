import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { authenticator } from 'otplib';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';
import { Wallet } from '../wallet/entities/wallet.entity';
import { Transaction, TransactionType } from '../transactions/entities/transaction.entity';
import { TransferConfirmation, TransferStatus } from '../transfer-confirmations/entities/transfer-confirmation.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class TransfersService {
  constructor(
    @InjectRepository(Wallet) private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(Transaction) private readonly txRepo: Repository<Transaction>,
    @InjectRepository(TransferConfirmation) private readonly confirmRepo: Repository<TransferConfirmation>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  async create(senderId: number, dto: { destinatario: string; monto: number; descripcion?: string; idempotencyKey: string }, ip?: string, userAgent?: string) {
    const existing = await this.confirmRepo.findOne({ where: { idempotencyKey: dto.idempotencyKey } });
    if (existing) {
      if (existing.status === TransferStatus.COMPLETADA) throw new BadRequestException('Transfer already processed');
      return { uuid: existing.uuid, estado: existing.status, requiere_totp: existing.requiresTotp, expira_en: Math.max(0, Math.floor((existing.expiresAt.getTime() - Date.now()) / 1000)) };
    }

    const sender = await this.userRepo.findOne({ where: { id: senderId } });
    if (!sender) throw new NotFoundException('Sender not found');

    const recipient = await this.userRepo.findOne({ where: [{ email: dto.destinatario }, { phone: dto.destinatario }] });
    if (!recipient) throw new NotFoundException('Recipient not found');
    if (recipient.id === senderId) throw new BadRequestException('Cannot transfer to yourself');

    const senderWallet = await this.walletRepo.findOne({ where: { userId: senderId } });
    if (!senderWallet) throw new NotFoundException('Sender wallet not found');
    if (Number(senderWallet.balance) < Number(dto.monto)) throw new BadRequestException('Insufficient balance');

    const amount = Number(dto.monto);
    const requiresTotp = amount > 500;
    const confirmation = this.confirmRepo.create({
      uuid: uuidv4(), senderId, senderUuid: sender.uuid, recipientId: recipient.id,
      recipientUuid: recipient.uuid, recipientName: recipient.fullName, amount,
      description: dto.descripcion || '', idempotencyKey: dto.idempotencyKey,
      requiresTotp, expiresAt: new Date(Date.now() + 2 * 60 * 1000),
    });
    const saved = await this.confirmRepo.save(confirmation);
    return { uuid: saved.uuid, estado: saved.status, recipient_name: saved.recipientName, requiere_totp: requiresTotp, expira_en: 120 };
  }

  async confirm(confirmationUuid: string, senderId: number, totpCode?: string, ip?: string, userAgent?: string) {
    const confirmation = await this.confirmRepo.findOne({ where: { uuid: confirmationUuid, senderId } });
    if (!confirmation) throw new NotFoundException('Transfer confirmation not found');
    if (confirmation.status !== TransferStatus.PENDIENTE_CONFIRMACION) throw new BadRequestException(`Transfer already ${confirmation.status.toLowerCase()}`);
    if (confirmation.expiresAt < new Date()) {
      confirmation.status = TransferStatus.EXPIRADA;
      await this.confirmRepo.save(confirmation);
      throw new BadRequestException('Transfer confirmation expired');
    }

    if (confirmation.requiresTotp) {
      if (!totpCode) throw new BadRequestException('TOTP required for transfers > 500 Bs');
      const user = await this.userRepo.findOne({ where: { id: senderId } });
      if (!user || !user.mfaSecret) throw new BadRequestException('MFA not configured');
      if (!authenticator.verify({ token: totpCode, secret: user.mfaSecret })) throw new BadRequestException('Invalid TOTP');
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const senderWallet = await qr.manager
        .createQueryBuilder(Wallet, 'w').setLock('pessimistic_write')
        .where('w.userId = :uid', { uid: senderId }).getOne();
      const recipientWallet = await qr.manager
        .createQueryBuilder(Wallet, 'w').setLock('pessimistic_write')
        .where('w.userId = :uid', { uid: confirmation.recipientId }).getOne();
      if (!senderWallet || !recipientWallet) throw new NotFoundException('Wallet not found');

      const amount = Number(confirmation.amount);
      const sb = Number(senderWallet.balance);
      if (sb < amount) throw new BadRequestException('Insufficient balance');

      const sa = sb - amount;
      const rb = Number(recipientWallet.balance);
      const ra = rb + amount;

      await qr.manager.update(Wallet, senderWallet.id, { balance: sa });
      await qr.manager.update(Wallet, recipientWallet.id, { balance: ra });

      const senderName = (await this.userRepo.findOne({ where: { id: senderId } }))?.fullName || '';
      await qr.manager.save(this.txRepo.create({
        userId: senderId, type: TransactionType.ENVIO, amount, balanceBefore: sb, balanceAfter: sa,
        counterpartyUuid: confirmation.recipientUuid, counterpartyName: confirmation.recipientName,
        description: confirmation.description || 'Transferencia enviada', transferUuid: confirmation.uuid, idempotencyKey: confirmation.idempotencyKey,
      }));
      await qr.manager.save(this.txRepo.create({
        userId: confirmation.recipientId, type: TransactionType.RECEPCION, amount, balanceBefore: rb, balanceAfter: ra,
        counterpartyUuid: confirmation.senderUuid, counterpartyName: senderName,
        description: confirmation.description || 'Transferencia recibida', transferUuid: confirmation.uuid, idempotencyKey: confirmation.idempotencyKey,
      }));

      confirmation.status = TransferStatus.COMPLETADA;
      await qr.manager.save(confirmation);
      await qr.commitTransaction();

      const sender = await this.userRepo.findOne({ where: { id: senderId } });
      await this.auditService.log('TRANSFER', `Transfer ${amount} Bs to ${confirmation.recipientName}`, sender?.uuid, sender?.email, ip, userAgent);
      return { uuid: confirmation.uuid, estado: 'COMPLETADA', monto: amount, destinatario: confirmation.recipientName, saldo_restante: sa };
    } catch (e) {
      await qr.rollbackTransaction();
      throw e;
    } finally {
      await qr.release();
    }
  }
}
