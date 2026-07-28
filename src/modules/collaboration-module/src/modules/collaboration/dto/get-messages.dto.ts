import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class GetMessagesDto {
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  limit?: number = 50;

  // Cursor-based pagination — pass the oldest message ID from the previous page
  @IsUUID('4')
  @IsOptional()
  before?: string;
}
