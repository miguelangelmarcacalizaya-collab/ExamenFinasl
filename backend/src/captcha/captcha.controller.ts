import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { CaptchaService } from './captcha.service';

@Controller('captcha')
export class CaptchaController {
  constructor(private readonly captchaService: CaptchaService) {}

  @Get('challenge')
  @HttpCode(HttpStatus.OK)
  async getChallenge() { return this.captchaService.generateChallenge(); }
}
