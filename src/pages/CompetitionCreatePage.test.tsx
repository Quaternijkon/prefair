import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CompetitionCreatePage } from "./CompetitionCreatePage";
import { useNavigation } from "../stores/navigationStore";

vi.mock("../db/repositories/projectRepository", () => ({
  getProject: vi.fn(async () => ({
    id: "project-1",
    name: "Test Project",
    itemType: "image",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    schemaVersion: 1,
  })),
}));

vi.mock("../db/repositories/itemRepository", () => ({
  getItemsByProject: vi.fn(async () => [
    {
      id: "item-1",
      projectId: "project-1",
      type: "image",
      name: "Item 1",
      tags: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "item-2",
      projectId: "project-1",
      type: "image",
      name: "Item 2",
      tags: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ]),
}));

vi.mock("../db/repositories/competitionRepository", () => ({
  createCompetition: vi.fn(),
}));

describe("CompetitionCreatePage", () => {
  it("keeps future competition modes visible but disabled", async () => {
    useNavigation.setState({
      page: { route: "competition-create", projectId: "project-1" },
      history: [],
    });

    render(<CompetitionCreatePage />);

    await waitFor(() => {
      expect(screen.getByText("创建比赛")).toBeInTheDocument();
    });

    expect(screen.getByRole("option", { name: "Elo 积分排位赛" })).toBeEnabled();
    expect(screen.getByRole("option", { name: "智能采样赛（增强阶段可用）" })).toBeDisabled();
    expect(screen.getByRole("option", { name: "单淘汰赛（增强阶段可用）" })).toBeDisabled();
    expect(screen.getByRole("option", { name: "循环赛（增强阶段可用）" })).toBeDisabled();
    expect(screen.getByRole("option", { name: "瑞士轮（增强阶段可用）" })).toBeDisabled();
  });
});
