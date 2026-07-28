import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class AddCollaboration1781250600000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {

    await queryRunner.createTable(new Table({
      name: 'conversation',
      columns: [
        { name: 'id',            type: 'uuid',         isPrimary: true, generationStrategy: 'uuid', default: 'uuid_generate_v4()' },
        { name: 'title',         type: 'varchar',      length: '200',  isNullable: true },
        { name: 'type',          type: 'enum',         enum: ['direct', 'application', 'quest'], default: "'direct'" },
        { name: 'contextType',   type: 'varchar',      length: '50',   isNullable: true },
        { name: 'contextId',     type: 'uuid',         isNullable: true },
        { name: 'lastMessageAt', type: 'timestamptz',  isNullable: true },
        { name: 'createdAt',     type: 'timestamptz',  default: 'now()' },
        { name: 'updatedAt',     type: 'timestamptz',  default: 'now()' },
        { name: 'deletedAt',     type: 'timestamptz',  isNullable: true },
      ],
    }), true);

    await queryRunner.createTable(new Table({
      name: 'conversation_participant',
      columns: [
        { name: 'id',             type: 'uuid',        isPrimary: true, generationStrategy: 'uuid', default: 'uuid_generate_v4()' },
        { name: 'conversationId', type: 'uuid' },
        { name: 'userId',         type: 'uuid' },
        { name: 'lastReadAt',     type: 'timestamptz', isNullable: true },
        { name: 'hasLeft',        type: 'boolean',     default: false },
        { name: 'createdAt',      type: 'timestamptz', default: 'now()' },
        { name: 'updatedAt',      type: 'timestamptz', default: 'now()' },
        { name: 'deletedAt',      type: 'timestamptz', isNullable: true },
      ],
      uniques:    [{ columnNames: ['conversationId', 'userId'] }],
      foreignKeys: [{
        columnNames: ['conversationId'],
        referencedTableName: 'conversation',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }],
    }), true);

    await queryRunner.createTable(new Table({
      name: 'message',
      columns: [
        { name: 'id',             type: 'uuid',        isPrimary: true, generationStrategy: 'uuid', default: 'uuid_generate_v4()' },
        { name: 'conversationId', type: 'uuid' },
        { name: 'senderId',       type: 'uuid' },
        { name: 'content',        type: 'text' },
        { name: 'status',         type: 'enum',        enum: ['sent', 'delivered', 'read'], default: "'sent'" },
        { name: 'attachmentUrl',  type: 'varchar',     length: '500',  isNullable: true },
        { name: 'isDeleted',      type: 'boolean',     default: false },
        { name: 'createdAt',      type: 'timestamptz', default: 'now()' },
        { name: 'updatedAt',      type: 'timestamptz', default: 'now()' },
        { name: 'deletedAt',      type: 'timestamptz', isNullable: true },
      ],
      foreignKeys: [{
        columnNames: ['conversationId'],
        referencedTableName: 'conversation',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }],
    }), true);

    // Indexes for common queries
    await queryRunner.createIndex('conversation_participant', new TableIndex({ columnNames: ['userId'] }));
    await queryRunner.createIndex('message', new TableIndex({ columnNames: ['conversationId', 'createdAt'] }));
    await queryRunner.createIndex('conversation', new TableIndex({ columnNames: ['lastMessageAt'] }));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('message', true);
    await queryRunner.dropTable('conversation_participant', true);
    await queryRunner.dropTable('conversation', true);
  }
}
