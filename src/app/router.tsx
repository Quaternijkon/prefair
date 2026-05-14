import { useNavigation } from "../stores/navigationStore";
import { ProjectListPage } from "../pages/ProjectListPage";
import { DecisionSetupPage } from "../pages/DecisionSetupPage";
import { ProjectOverviewPage } from "../pages/ProjectOverviewPage";
import { OptionBoardPage } from "../pages/OptionBoardPage";
import { CriteriaLabPage } from "../pages/CriteriaLabPage";
import { DecisionFunnelPage } from "../pages/DecisionFunnelPage";
import { DecisionJournalPage } from "../pages/DecisionJournalPage";
import { TemplateLibraryPage } from "../pages/TemplateLibraryPage";
import { BackupCenterPage } from "../pages/BackupCenterPage";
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
    case "decision-setup":
      return <DecisionSetupPage />;
    case "project-overview":
      return <ProjectOverviewPage />;
    case "dataset":
    case "option-board":
      return <OptionBoardPage />;
    case "criteria-lab":
      return <CriteriaLabPage />;
    case "decision-funnel":
      return <DecisionFunnelPage />;
    case "decision-journal":
      return <DecisionJournalPage />;
    case "template-library":
      return <TemplateLibraryPage />;
    case "backup-center":
      return <BackupCenterPage />;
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
