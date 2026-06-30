import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Gender, Intent } from '@vouch/database';

export class UpsertProfileDto {
  @IsString()
  @Length(2, 50)
  displayName!: string;

  /** ISO date (YYYY-MM-DD). Age 21–40 enforced in the service. */
  @IsDateString()
  dob!: string;

  @IsEnum(Gender)
  gender!: Gender;

  @IsEnum(Intent)
  intent!: Intent;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsString()
  religion?: string;

  @IsOptional()
  @IsString()
  community?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @IsLongitude()
  lng?: number;

  @IsOptional()
  @IsInt()
  @Min(120)
  @Max(220)
  heightCm?: number;
}
