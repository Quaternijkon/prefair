import { create } from "zustand";
import type { Project } from "../types/project";
import * as projectRepo from "../db/repositories/projectRepository";

interface ProjectState {
  projects: Project[];
  loading: boolean;
  loadProjects: () => Promise<void>;
  addProject: (project: Project) => void;
  removeProject: (id: string) => void;
  updateProject: (id: string, data: Partial<Pick<Project, "name" | "description">>) => Promise<void>;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  loading: false,
  loadProjects: async () => {
    set({ loading: true });
    const projects = await projectRepo.getAllProjects();
    set({ projects, loading: false });
  },
  addProject: (project) => {
    set((s) => ({ projects: [project, ...s.projects] }));
  },
  removeProject: (id) => {
    set((s) => ({ projects: s.projects.filter((p) => p.id !== id) }));
  },
  updateProject: async (id, data) => {
    await projectRepo.updateProject(id, data);
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, ...data } : p)),
    }));
  },
}));
