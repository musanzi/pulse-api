import { CreateConversationDto } from '../../dto/create-conversation.dto';
export class CreateConversationCommand {
  constructor(public readonly creatorId: string, public readonly dto: CreateConversationDto) {}
}
