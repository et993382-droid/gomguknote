import { getDocClient, tableName, type DocClient } from "./client";
import type { DbContext } from "./context";
import * as attachments from "./attachments";
import * as projects from "./projects";
import * as requirements from "./requirements";
import * as users from "./users";

export type { DbContext } from "./context";

// 주입 가능한 저장소 묶음. 테스트는 createDb({ client: 목, table, now }) 로 쓴다.
export function createDb(ctx: DbContext) {
  return {
    projects: {
      create: (input: projects.CreateProjectInput) => projects.createProject(ctx, input),
      get: (id: string) => projects.getProject(ctx, id),
      list: (options?: { page?: number; pageSize?: number }) =>
        projects.listProjects(ctx, options),
      listAll: () => projects.listAllProjects(ctx),
      listTrash: () => projects.listTrashedProjects(ctx),
      update: (id: string, patch: projects.UpdateProjectInput) =>
        projects.updateProject(ctx, id, patch),
      softDelete: (id: string) => projects.softDeleteProject(ctx, id),
      restore: (id: string) => projects.restoreProject(ctx, id),
      purge: (id: string) => projects.purgeProject(ctx, id),
    },
    requirements: {
      list: (projectId: string, options?: { status?: "draft" | "confirmed" }) =>
        requirements.listRequirements(ctx, projectId, options),
      get: (projectId: string, requirementId: string) =>
        requirements.getRequirement(ctx, projectId, requirementId),
      create: (projectId: string, input: requirements.CreateRequirementInput) =>
        requirements.createRequirement(ctx, projectId, input),
      update: (
        projectId: string,
        requirementId: string,
        patch: requirements.UpdateRequirementInput,
      ) => requirements.updateRequirement(ctx, projectId, requirementId, patch),
      remove: (projectId: string, requirementId: string) =>
        requirements.deleteRequirement(ctx, projectId, requirementId),
    },
    attachments: {
      list: (projectId: string, options?: { includeDeleted?: boolean }) =>
        attachments.listAttachments(ctx, projectId, options),
      get: (projectId: string, attachmentId: string) =>
        attachments.getAttachment(ctx, projectId, attachmentId),
      create: (projectId: string, input: attachments.CreateAttachmentInput) =>
        attachments.createAttachment(ctx, projectId, input),
      softDelete: (projectId: string, attachmentId: string) =>
        attachments.softDeleteAttachment(ctx, projectId, attachmentId),
      removeItem: (projectId: string, attachmentId: string) =>
        attachments.deleteAttachmentItem(ctx, projectId, attachmentId),
    },
    users: {
      getByEmail: (email: string) => users.getUserByEmail(ctx, email),
      upsertAdmin: (input: { email: string; passwordHash: string; name?: string | null }) =>
        users.upsertAdminUser(ctx, input),
    },
  };
}

export type Db = ReturnType<typeof createDb>;

// 앱 코드가 쓰는 기본 인스턴스: 클라이언트·테이블 이름은 호출 시점에 환경변수에서 읽는다
// (Lambda 콜드 스타트 전에는 env가 확정되지 않으므로 지연 평가).
const lazyClient: DocClient = {
  send: (command) => getDocClient().send(command),
};

const lazyContext: DbContext = {
  client: lazyClient,
  get table() {
    return tableName();
  },
  now: () => new Date(),
};

export const db: Db = createDb(lazyContext);
