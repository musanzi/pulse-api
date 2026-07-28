import { AbstractEntity } from '@/modules/database/abstract.entity';
import { Column, Entity, OneToMany } from 'typeorm';
import { ConversationType } from '../enums';
import { ConversationParticipant } from './conversation-participant.entity';
import { Message } from './message.entity';

/**
 * Conversation — a named thread between 2+ participants.
 *
 * contextType + contextId allow a thread to be scoped to:
 *   - An Application  (contextType = 'application', contextId = application.id)
 *   - A Quest         (contextType = 'quest',       contextId = quest.id)
 *   - Nothing         (contextType = null — direct message)
 *
 * Kept as plain UUID columns so CollaborationModule has zero hard imports
 * on ApplicationsModule or QuestsModule.
 */
@Entity()
export class Conversation extends AbstractEntity {
  @Column({ type: 'varchar', length: 200, nullable: true })
  title: string;

  @Column({ type: 'enum', enum: ConversationType, default: ConversationType.DIRECT })
  type: ConversationType;

  // Optional context link — null for direct messages
  @Column({ type: 'varchar', length: 50, nullable: true })
  contextType: string;

  @Column({ type: 'uuid', nullable: true })
  contextId: string;

  // Soft-computed: updated whenever a new message is sent (for sorting inbox)
  @Column({ type: 'timestamptz', nullable: true })
  lastMessageAt: Date;

  @OneToMany(() => ConversationParticipant, (p) => p.conversation, { cascade: true })
  participants: ConversationParticipant[];

  @OneToMany(() => Message, (m) => m.conversation)
  messages: Message[];
}
