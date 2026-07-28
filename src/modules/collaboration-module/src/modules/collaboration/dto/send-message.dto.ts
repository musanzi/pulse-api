import { IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @MinLength(1, { message: 'Message cannot be empty' })
  @MaxLength(5000, { message: 'Message cannot exceed 5000 characters' })
  content: string;

  @IsUrl({ protocols: ['http', 'https'], require_tld: true })
  @IsOptional()
  attachmentUrl?: string;
}
