import {
  IsArray, IsEnum, IsOptional, IsString, IsUUID,
  ArrayMinSize, ArrayMaxSize, MaxLength, MinLength,
} from 'class-validator';
import { ConversationType } from '../enums';

export class CreateConversationDto {
  @IsString()
  @IsOptional()
  @MaxLength(200)
  title?: string;

  @IsEnum(ConversationType)
  @IsOptional()
  type?: ConversationType = ConversationType.DIRECT;

  /**
   * Other participant user IDs (the creator is added automatically).
   * Direct message: exactly 1 other participant.
   * Application/Quest thread: up to 50 participants.
   */
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one other participant is required' })
  @ArrayMaxSize(50)
  @IsUUID('4', { each: true, message: 'Each participantId must be a valid UUID' })
  participantIds: string[];

  // Optional context link
  @IsString()
  @IsOptional()
  contextType?: string;

  @IsUUID('4')
  @IsOptional()
  contextId?: string;
}
