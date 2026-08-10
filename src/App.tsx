import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "@/pages/HomePage";
import GroupSelectPage from "@/pages/GroupSelectPage";
import SpaceSelectPage from "@/pages/SpaceSelectPage";
import CapturePage from "@/pages/CapturePage";
import AnalyzingPage from "@/pages/AnalyzingPage";
import ResultPage from "@/pages/ResultPage";
import HistoryPage from "@/pages/HistoryPage";
import FailPage from "@/pages/FailPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/group-select" element={<GroupSelectPage />} />
      <Route path="/space-select" element={<SpaceSelectPage />} />
      <Route path="/capture" element={<CapturePage />} />
      <Route path="/capture/failed" element={<FailPage />} />
      <Route path="/analyzing" element={<AnalyzingPage />} />
      <Route path="/result/:analysisId" element={<ResultPage />} />
      <Route path="/history" element={<HistoryPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
