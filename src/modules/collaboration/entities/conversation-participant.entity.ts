import { AbstractEntity } from '@/modules/database/abstract.entity';
import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { Conversation } from './conversation.entity';

/**
 * ConversationParticipant — join table between Conversation and User.
 *
 * Tracks per-user read state (lastReadAt) so we can compute unread counts
 * without scanning every message each time.
 */
@Entity()
@Unique(['conversationId', 'userId'])
export class ConversationParticipant extends AbstractEntity {
  @Column({ type: 'uuid' })
  conversationId: string;

  // Plain FK — no import of UserModule
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'timestamptz', nullable: true })
  lastReadAt: Date;

  // Soft-delete participant without destroying conversation
  @Column({ type: 'boolean', default: false })
  hasLeft: boolean;

  @ManyToOne(() => Conversation, (c) => c.participants, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversationId' })
  conversation: Conversation;
}
