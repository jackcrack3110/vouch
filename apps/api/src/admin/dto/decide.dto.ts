import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class DecideDto {
  @IsIn(['approve', 'reject'])
  decision!: 'approve' | 'reject';

  /** Internal note for a rejection (never about a third party). */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}
