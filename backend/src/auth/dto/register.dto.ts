import { IsString, IsEmail, Length, Matches, IsNotEmpty, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @IsNotEmpty() @Length(2, 255)
  fullName: string;

  @IsString() @IsNotEmpty() @Length(5, 20)
  ci: string;

  @IsEmail() @IsNotEmpty()
  email: string;

  @IsString() @IsNotEmpty() @Length(7, 20)
  phone: string;

  @IsString() @IsNotEmpty() @MinLength(10)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{10,}$/, {
    message: 'Password: min 10 chars, uppercase, lowercase, digit, symbol',
  })
  password: string;

  @IsString() @IsNotEmpty()
  captchaId: string;

  @IsString() @IsNotEmpty()
  captchaAnswer: string;
}
