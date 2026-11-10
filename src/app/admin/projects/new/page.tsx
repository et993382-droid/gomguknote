import { ProjectForm } from "@/components/ProjectForm";

export const dynamic = "force-dynamic";

export default function NewProjectPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">새 프로젝트</h1>
      <ProjectForm mode="new" />
    </div>
  );
}
