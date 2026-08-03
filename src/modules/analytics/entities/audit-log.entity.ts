import { AbstractEntity } from '@/modules/database/abstract.entity';
import { Column, Entity, Index } from 'typeorm';

/**
 * An audit trail entry: one row per state-changing request made by an
 * authenticated user. Written automatically by AuditLogInterceptor.
 */
@Entity()
export class AuditLog extends AbstractEntity {
  @Index()
  @Column({ type: 'uuid', nullable: true })
  userId: string;

  @Column({ type: 'varchar', length: 10 })
  method: string;

  @Column({ type: 'varchar', length: 500 })
  path: string;

  @Column({ type: 'int' })
  statusCode: number;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ipAddress: string;
}
