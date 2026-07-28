import { GetMessagesDto } from '../../dto/get-messages.dto';
export class GetMessagesQuery {
  constructor(
    public readonly userId: string,
    public readonly conversationId: string,
    public readonly dto: GetMessagesDto,
  ) {}
}
