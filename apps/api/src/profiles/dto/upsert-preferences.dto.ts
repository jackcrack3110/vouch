import { IsArray, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Gender } from '@vouch/database';
import { AGE } from '@vouch/shared';

export class UpsertPreferencesDto {
  @IsInt()
  @Min(AGE.MIN)
  @Max(AGE.MAX)
  ageMin!: number;

  @IsInt()
  @Min(AGE.MIN)
  @Max(AGE.MAX)
  ageMax!: number;

  @IsInt()
  @Min(1)
  @Max(500)
  distanceKm!: number;

  @IsEnum(Gender)
  genderPref!: Gender;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  religionFilter?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  communityFilter?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languageFilter?: string[];
}
