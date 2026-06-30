import { IsBoolean, IsEnum, IsString } from 'class-validator';
import { ConsentPurpose } from '@vouch/database';

export class ConsentDto {
  @IsEnum(ConsentPurpose)
  purpose!: ConsentPurpose;

  @IsBoolean()
  granted!: boolean;

  @IsString()
  version!: string;
}
