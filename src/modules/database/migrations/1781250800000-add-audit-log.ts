import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuditLog1781250800000 implements MigrationInterface {
  name = 'AddAuditLog1781250800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "audit_log" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, "userId" uuid, "method" character varying(10) NOT NULL, "path" character varying(500) NOT NULL, "statusCode" integer NOT NULL, "ipAddress" character varying(64), CONSTRAINT "PK_audit_log" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(`CREATE INDEX "IDX_audit_log_userId" ON "audit_log" ("userId")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_audit_log_userId"`);
    await queryRunner.query(`DROP TABLE "audit_log"`);
  }
}
