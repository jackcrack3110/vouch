import { ArrayMinSize, IsArray, IsEnum } from 'class-validator';
import { SignalKey } from '@vouch/database';

export class SubmitReputationDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(SignalKey, { each: true })
  signals!: SignalKey[];
}
