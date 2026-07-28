import { IsUUID } from 'class-validator';

export class MarkReadDto {
  /** ID of the last message the user has seen */
  @IsUUID('4')
  lastReadMessageId: string;
}
