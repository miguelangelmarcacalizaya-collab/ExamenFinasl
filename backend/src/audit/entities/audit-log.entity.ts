import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'uuid', name: 'user_uuid', nullable: true })
  userUuid: string;

  @Column({ length: 255, name: 'user_email', nullable: true })
  userEmail: string;

  @Column({ length: 50 })
  action: string;

  @Column({ type: 'text', nullable: true })
  details: string;

  @Column({ length: 45, nullable: true })
  ip: string;

  @Column({ name: 'user_agent', length: 500, nullable: true })
  userAgent: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
