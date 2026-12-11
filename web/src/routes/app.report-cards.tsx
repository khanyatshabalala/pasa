import { createFileRoute } from "@tanstack/react-router";
import { ReportCardsPage } from "@/features/report-cards/ReportCardsPage";

export const Route = createFileRoute("/app/report-cards")({
  component: ReportCardsPage,
});
