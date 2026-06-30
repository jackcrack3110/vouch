import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { ReportCategory } from '@vouch/database';

export class CreateReportDto {
  @IsUUID()
  subjectId!: string;

  @IsEnum(ReportCategory)
  category!: ReportCategory;

  /** Structured context only (e.g. a messageId/matchId) — never free text about a person. */
  @IsOptional()
  @IsString()
  contextRef?: string;
}

export class BlockDto {
  @IsUUID()
  blockedId!: string;
}
