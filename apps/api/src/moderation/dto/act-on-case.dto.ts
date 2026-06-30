import { IsEnum, IsString, MaxLength, MinLength } from 'class-validator';
import { ModActionType } from '@vouch/database';

export class ActOnCaseDto {
  @IsEnum(ModActionType)
  action!: ModActionType;

  /** Required rationale — written to the immutable audit log. */
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  justification!: string;
}
