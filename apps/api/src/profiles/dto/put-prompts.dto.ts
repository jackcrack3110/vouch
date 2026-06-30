import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsString,
  Length,
  Min,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class PromptDto {
  @IsString()
  @Length(2, 60)
  promptKey!: string;

  /** Self-expression only — never about another person. */
  @IsString()
  @MaxLength(300)
  answer!: string;

  @IsInt()
  @Min(0)
  position!: number;
}

export class PutPromptsDto {
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => PromptDto)
  prompts!: PromptDto[];
}
