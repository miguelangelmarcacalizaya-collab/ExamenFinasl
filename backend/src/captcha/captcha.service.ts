import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { CaptchaChallenge } from './entities/captcha-challenge.entity';

@Injectable()
export class CaptchaService {
  constructor(
    @InjectRepository(CaptchaChallenge) private readonly repo: Repository<CaptchaChallenge>,
  ) {}

  async generateChallenge(): Promise<{ challengeId: string; question: string }> {
    const operators = ['+', '-', '*'];
    const op = operators[Math.floor(Math.random() * 3)];
    let a = 0, b = 0, answer = 0;

    if (op === '+') { a = Math.floor(Math.random() * 50) + 1; b = Math.floor(Math.random() * 50) + 1; answer = a + b; }
    else if (op === '-') { a = Math.floor(Math.random() * 50) + 10; b = Math.floor(Math.random() * 50) + 1; if (b > a) { const t = a; a = b; b = t; } answer = a - b; }
    else if (op === '*') { a = Math.floor(Math.random() * 12) + 1; b = Math.floor(Math.random() * 10) + 1; answer = a * b; }

    const id = uuidv4();
    await this.repo.save(this.repo.create({
      challengeId: id, question: `What is ${a} ${op} ${b}?`, answer: String(answer),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    }));
    return { challengeId: id, question: `What is ${a} ${op} ${b}?` };
  }

  async verifyChallenge(challengeId: string, answer: string): Promise<void> {
    const c = await this.repo.findOne({ where: { challengeId } });
    if (!c) throw new BadRequestException('Invalid captcha');
    if (c.isUsed) throw new BadRequestException('Captcha already used');
    if (c.expiresAt < new Date()) throw new BadRequestException('Captcha expired');
    if (c.answer !== answer.trim()) throw new BadRequestException('Invalid captcha answer');
    await this.repo.update(c.id, { isUsed: true });
  }
}
