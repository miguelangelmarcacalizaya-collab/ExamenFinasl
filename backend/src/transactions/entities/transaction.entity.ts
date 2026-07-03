import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum TransactionType {
  RECARGA = 'RECARGA',
  ENVIO = 'ENVIO',
  RECEPCION = 'RECEPCION',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'uuid', unique: true, generated: 'uuid' })
  uuid: string;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'enum', enum: TransactionType })
  type: TransactionType;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, name: 'balance_before' })
  balanceBefore: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, name: 'balance_after' })
  balanceAfter: number;

  @Column({ name: 'counterparty_uuid', type: 'uuid', nullable: true })
  counterpartyUuid: string;

  @Column({ name: 'counterparty_name', length: 255, nullable: true })
  counterpartyName: string;

  @Column({ length: 500, nullable: true })
  description: string;

  @Column({ name: 'transfer_uuid', type: 'uuid', nullable: true })
  transferUuid: string;

  @Column({ name: 'idempotency_key', type: 'uuid', nullable: true })
  idempotencyKey: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
