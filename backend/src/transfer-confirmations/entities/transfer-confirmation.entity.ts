import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum TransferStatus {
  PENDIENTE_CONFIRMACION = 'PENDIENTE_CONFIRMACION',
  COMPLETADA = 'COMPLETADA',
  EXPIRADA = 'EXPIRADA',
}

@Entity('transfer_confirmations')
export class TransferConfirmation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'uuid', unique: true })
  uuid: string;

  @Column({ name: 'sender_id' })
  senderId: number;

  @Column({ name: 'sender_uuid', type: 'uuid' })
  senderUuid: string;

  @Column({ name: 'recipient_id' })
  recipientId: number;

  @Column({ name: 'recipient_uuid', type: 'uuid' })
  recipientUuid: string;

  @Column({ name: 'recipient_name', length: 255 })
  recipientName: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @Column({ length: 500, nullable: true })
  description: string;

  @Column({ name: 'idempotency_key', type: 'uuid' })
  idempotencyKey: string;

  @Column({ type: 'enum', enum: TransferStatus, default: TransferStatus.PENDIENTE_CONFIRMACION })
  status: TransferStatus;

  @Column({ name: 'requires_totp', default: false })
  requiresTotp: boolean;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
