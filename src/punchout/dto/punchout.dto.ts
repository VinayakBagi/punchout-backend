import { IsString, IsOptional } from 'class-validator';
export class PunchoutSetupDto {
  @IsString()
  buyerCookie: string;

  @IsString()
  @IsOptional()
  supplierSetupURL?: string;

  @IsString()
  returnURL: string;

  @IsString()
  @IsOptional()
  operation?: string;
}

export class PunchoutOrderDto {
  @IsString()
  cartId: string;

  @IsString()
  buyerCookie: string;
}
