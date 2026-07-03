import { IsString, IsNumber, Min, Max, Length, IsOptional } from 'class-validator';

export class CreateTransferDto {
  @IsString() @Length(3, 255)
  destinatario: string;

  @IsNumber() @Min(1) @Max(5000)
  monto: number;

  @IsString() @IsOptional() @Length(0, 500)
  descripcion?: string;
}
