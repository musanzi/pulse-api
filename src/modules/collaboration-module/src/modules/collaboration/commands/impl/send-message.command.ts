import { SendMessageDto } from '../../dto/send-message.dto';
export class SendMessageCommand {
  constructor(
    public readonly senderId: string,
    public readonly conversationId: string,
    public readonly dto: SendMessageDto,
  ) {}
}
