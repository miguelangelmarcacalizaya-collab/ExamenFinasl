import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '../../.env') });

import { User, UserRole } from '../users/entities/user.entity';
import { Wallet } from '../wallet/entities/wallet.entity';
import { RefreshToken } from '../refresh-tokens/entities/refresh-token.entity';
import { Transaction } from '../transactions/entities/transaction.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { CaptchaChallenge } from '../captcha/entities/captcha-challenge.entity';
import { TransferConfirmation } from '../transfer-confirmations/entities/transfer-confirmation.entity';

async function seed() {
  const ds = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'securewallet',
    entities: [User, Wallet, RefreshToken, Transaction, AuditLog, CaptchaChallenge, TransferConfirmation],
    synchronize: true,
  });

  await ds.initialize();
  console.log('Seeding database...');

  const userRepo = ds.getRepository(User);
  const walletRepo = ds.getRepository(Wallet);
  const rounds = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);

  // Admin
  if (!(await userRepo.findOne({ where: { email: 'admin@securewallet.com' } }))) {
    const admin = await userRepo.save(userRepo.create({
      fullName: 'Admin SecureWallet', ci: '1234567', email: 'admin@securewallet.com',
      phone: '70000000', passwordHash: await bcrypt.hash('Admin1234!', rounds),
      role: UserRole.ADMIN,
    }));
    await walletRepo.save(walletRepo.create({ userId: admin.id, balance: 10000 }));
    console.log('Admin: admin@securewallet.com / Admin1234!');
  }

  // User 1
  if (!(await userRepo.findOne({ where: { email: 'juan@example.com' } }))) {
    const u1 = await userRepo.save(userRepo.create({
      fullName: 'Juan Pérez', ci: '7654321', email: 'juan@example.com',
      phone: '70123456', passwordHash: await bcrypt.hash('UserPass1!', rounds),
    }));
    await walletRepo.save(walletRepo.create({ userId: u1.id, balance: 5000 }));
    console.log('User 1: juan@example.com / UserPass1!');
  }

  // User 2
  if (!(await userRepo.findOne({ where: { email: 'maria@example.com' } }))) {
    const u2 = await userRepo.save(userRepo.create({
      fullName: 'María García', ci: '7654322', email: 'maria@example.com',
      phone: '70123457', passwordHash: await bcrypt.hash('UserPass2@', rounds),
    }));
    await walletRepo.save(walletRepo.create({ userId: u2.id, balance: 2500 }));
    console.log('User 2: maria@example.com / UserPass2@');
  }

  await ds.destroy();
  console.log('\nSeed complete!');
  console.log('Admin: admin@securewallet.com / Admin1234!');
  console.log('User:  juan@example.com / UserPass1!');
  console.log('User:  maria@example.com / UserPass2@');
  console.log('MFA disabled by default. Enable via POST /api/v1/auth/mfa/enable');
}

seed().catch(e => { console.error('Seed failed:', e); process.exit(1); });
