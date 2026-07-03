import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { User, UserRole } from './entities/user.entity';
import { Wallet } from '../wallet/entities/wallet.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(Wallet) private readonly walletRepository: Repository<Wallet>,
    private readonly configService: ConfigService,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findByUuid(uuid: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { uuid } });
  }

  async findById(id: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async createUser(data: { fullName: string; ci: string; email: string; phone: string; password: string }): Promise<User> {
    if (await this.findByEmail(data.email)) throw new ConflictException('Email already registered');
    if (await this.userRepository.findOne({ where: { ci: data.ci } })) throw new ConflictException('CI already registered');

    const rounds = parseInt(this.configService.get<string>('BCRYPT_ROUNDS', '12'), 10);
    const passwordHash = await bcrypt.hash(data.password, rounds);

    const user = this.userRepository.create({
      fullName: data.fullName, ci: data.ci, email: data.email, phone: data.phone,
      passwordHash, role: UserRole.USER,
    });
    const savedUser = await this.userRepository.save(user);
    const wallet = this.walletRepository.create({ userId: savedUser.id, balance: 0 });
    await this.walletRepository.save(wallet);
    return savedUser;
  }

  async validatePassword(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }

  async incrementFailedAttempts(userId: number): Promise<void> {
    const user = await this.findById(userId);
    if (!user) return;
    user.failedAttempts += 1;
    if (user.failedAttempts >= 5) {
      user.blockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      user.isBlocked = true;
    }
    await this.userRepository.save(user);
  }

  async resetFailedAttempts(userId: number): Promise<void> {
    const user = await this.findById(userId);
    if (user) {
      user.failedAttempts = 0;
      user.blockedUntil = null;
      await this.userRepository.save(user);
    }
  }

  async blockUser(uuid: string, block: boolean): Promise<User> {
    const user = await this.findByUuid(uuid);
    if (!user) throw new NotFoundException('User not found');
    user.isBlocked = block;
    if (!block) { user.failedAttempts = 0; user.blockedUntil = null; }
    return this.userRepository.save(user);
  }

  async findAll(page = 1, limit = 20): Promise<{ users: User[]; total: number }> {
    const [users, total] = await this.userRepository.findAndCount({
      select: ['id', 'uuid', 'fullName', 'ci', 'email', 'phone', 'role', 'mfaEnabled', 'isBlocked', 'failedAttempts', 'createdAt'],
      skip: (page - 1) * limit, take: limit, order: { createdAt: 'DESC' },
    });
    return { users, total };
  }
}
