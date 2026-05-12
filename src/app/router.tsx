import { useNavigation } from "../stores/navigationStore";
import { ProjectListPage } from "../pages/ProjectListPage";
import { ProjectOverviewPage } from "../pages/ProjectOverviewPage";
import { DatasetPage } from "../pages/DatasetPage";
import { CompetitionListPage } from "../pages/CompetitionListPage";
import { CompetitionCreatePage } from "../pages/CompetitionCreatePage";
import { CompetitionPlayPage } from "../pages/CompetitionPlayPage";
import { CompetitionResultsPage } from "../pages/CompetitionResultsPage";
import { CompetitionReportPage } from "../pages/CompetitionReportPage";
import { SettingsPage } from "../pages/SettingsPage";

export function Router() {
  const { page } = useNavigation();

  switch (page.route) {
    case "project-list":
      return <ProjectListPage />;
    case "project-overview":
      return <ProjectOverviewPage />;
    case "dataset":
      return <DatasetPage />;
    case "competition-list":
      return <CompetitionListPage />;
    case "competition-create":
      return <CompetitionCreatePage />;
    case "competition-play":
      return <CompetitionPlayPage />;
    case "competition-results":
      return <CompetitionResultsPage />;
    case "competition-report":
      return <CompetitionReportPage />;
    case "settings":
      return <SettingsPage />;
    default:
      return <ProjectListPage />;
  }
}
