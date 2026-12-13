ALTER TYPE "public"."user_role" ADD VALUE 'SUPER_ADMIN' BEFORE 'ADMIN';--> statement-breakpoint
CREATE TABLE "admin_student_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admin_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"assigned_by" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "admin_student_assignments" ADD CONSTRAINT "admin_student_assignments_admin_id_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_student_assignments" ADD CONSTRAINT "admin_student_assignments_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_student_assignments" ADD CONSTRAINT "admin_student_assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_student_assignments_active_student_idx" ON "admin_student_assignments" USING btree ("student_id") WHERE "admin_student_assignments"."ended_at" IS NULL;--> statement-breakpoint
CREATE INDEX "admin_student_assignments_active_admin_idx" ON "admin_student_assignments" USING btree ("admin_id","student_id") WHERE "admin_student_assignments"."ended_at" IS NULL;