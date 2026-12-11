import { createFileRoute } from "@tanstack/react-router";
import { ReportCardUploadPage } from "@/features/report-cards/ReportCardUploadPage";

export const Route = createFileRoute("/app/report-cards-upload")({
  component: ReportCardUploadPage,
});
