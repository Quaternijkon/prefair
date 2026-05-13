import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sidebar } from "./Sidebar";
import { useNavigation } from "../../stores/navigationStore";

describe("Sidebar", () => {
  it("uses the Pairwise Studio product name", () => {
    useNavigation.setState({
      page: { route: "project-list" },
      history: [],
    });

    render(<Sidebar />);

    expect(screen.getByText("Pairwise Studio")).toBeInTheDocument();
  });
});
