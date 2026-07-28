export enum ConversationType {
  DIRECT      = 'direct',       // Talent ↔ Recruiter / Coordinator DM
  APPLICATION = 'application',  // Thread scoped to an Application
  QUEST       = 'quest',        // Broadcast / announcement thread for a Quest
}

export enum MessageStatus {
  SENT      = 'sent',
  DELIVERED = 'delivered',
  READ      = 'read',
}
