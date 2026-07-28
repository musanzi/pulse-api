import { AbstractEntity } from '@/modules/database/abstract.entity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { MessageStatus } from '../enums';
import { Conversation } from './conversation.entity';

@Entity()
export class Message extends AbstractEntity {
  @Column({ type: 'uuid' })
  conversationId: string;

  // Sender — plain FK, no UserModule import
  @Column({ type: 'uuid' })
  senderId: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'enum', enum: MessageStatus, default: MessageStatus.SENT })
  status: MessageStatus;

  // Optional file attachment URL (e.g. document share)
  @Column({ type: 'varchar', length: 500, nullable: true })
  attachmentUrl: string;

  // Soft-delete for "unsend" — message row stays but content is cleared
  @Column({ type: 'boolean', default: false })
  isDeleted: boolean;

  @ManyToOne(() => Conversation, (c) => c.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversationId' })
  conversation: Conversation;
}
