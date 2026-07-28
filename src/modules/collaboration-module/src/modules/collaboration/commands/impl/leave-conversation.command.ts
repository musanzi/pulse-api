export class LeaveConversationCommand {
  constructor(
    public readonly userId: string,
    public readonly conversationId: string,
  ) {}
}
