import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from './entities/transaction.entity';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction) private readonly txRepo: Repository<Transaction>,
  ) {}

  async findAll(userId: number, page = 1, limit = 20, type?: string) {
    const where: any = { userId };
    if (type) where.type = type.toUpperCase();

    const [txs, total] = await this.txRepo.findAndCount({
      where, skip: (page - 1) * limit, take: limit, order: { createdAt: 'DESC' },
      select: ['uuid', 'type', 'amount', 'balanceBefore', 'balanceAfter', 'counterpartyUuid', 'counterpartyName', 'description', 'createdAt'],
    });
    return {
      transactions: txs.map(t => ({
        uuid: t.uuid, type: t.type, amount: Number(t.amount), balanceBefore: Number(t.balanceBefore),
        balanceAfter: Number(t.balanceAfter), counterpartyUuid: t.counterpartyUuid, counterpartyName: t.counterpartyName,
        description: t.description, createdAt: t.createdAt,
      })),
      total, page, limit, totalPages: Math.ceil(total / limit),
    };
  }
}
