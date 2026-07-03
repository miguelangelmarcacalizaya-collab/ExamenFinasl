import { IsString, IsNotEmpty, Length, IsUUID } from 'class-validator';

export class MfaVerifyDto {
  @IsUUID() @IsNotEmpty()
  mfaTicket: string;

  @IsString() @IsNotEmpty() @Length(6, 6)
  totpCode: string;
}
