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

vi.mock("../db/repositories/decisionRepository", () => ({
  getOptionReviewStateMap: vi.fn(async () => new Map()),
}));

describe("CompetitionCreatePage", () => {
  it("shows competition modes as visual choice cards", async () => {
    useNavigation.setState({
      page: { route: "competition-create", projectId: "project-1" },
      history: [],
    });

    render(<CompetitionCreatePage />);

    await waitFor(() => {
      expect(screen.getByText("创建比赛")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /智能快排/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /锦标赛/ })).toBeInTheDocument();
    expect(screen.getByText("颁奖台式快速决出冠军")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "比赛模式" })).not.toBeInTheDocument();
  });
});
