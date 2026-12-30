import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Library from './pages/Library';
import Lesson from './pages/Lesson';
import WordBank from './pages/WordBank';
import Exercises from './pages/Exercises';
import Writing from './pages/Writing';
import Proofread from './pages/Proofread';
import Path from './pages/Path';
import Squeeze from './pages/Squeeze';
import Vocabulary from './pages/Vocabulary';
import Resources from './pages/Resources';
import Texts from './pages/resources/Texts';
import Sheets from './pages/resources/Sheets';
import VocabAssessment from './pages/VocabAssessment';
import Settings from './pages/Settings';
import Limoncello from './pages/Limoncello';
import SourSip from './pages/SourSip';
import UnitCheck from './pages/UnitCheck';
import UnitPreview from './pages/UnitPreview';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Library />} />
        <Route path="read/:textId" element={<Lesson />} />
        <Route path="curriculum" element={<Path />} />
        <Route path="curriculum/unit/:unitId" element={<Path />} />
        <Route path="curriculum/unit/:unitId/preview" element={<UnitPreview />} />
        <Route path="curriculum/unit/:unitId/:kind" element={<UnitCheck />} />
        {/* The old address, for links from before the rename */}
        <Route path="path" element={<Navigate to="/curriculum" replace />} />
        <Route path="resources" element={<Resources />}>
          <Route index element={<Navigate to="texts" replace />} />
          <Route path="texts" element={<Texts />} />
          <Route path="sheets" element={<Sheets />} />
          <Route path="sheets/:sheetId" element={<Sheets />} />
          <Route path="vocabulary" element={<Vocabulary />} />
        </Route>
        {/* Vocabulary's address before Resources, with its group and filters */}
        <Route path="vocabulary" element={<KeepQuery to="/resources/vocabulary" />} />
        <Route path="vocabulary/assessment" element={<VocabAssessment />} />
        {/* The old address of the vocabulary exercise */}
        <Route path="vocabulary/practice" element={<Navigate to="/vocabulary/assessment" replace />} />
        <Route path="words" element={<WordBank />} />
        <Route path="exercises" element={<Exercises />} />
        <Route path="exercises/write" element={<Writing />} />
        <Route path="exercises/write/:setId" element={<Writing />} />
        <Route path="exercises/proofread" element={<Proofread />} />
        <Route path="exercises/squeeze" element={<Squeeze />} />
        <Route path="exercises/limoncello" element={<Limoncello />} />
        <Route path="exercises/sour-sip" element={<SourSip />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

/** A redirect that keeps the query string (?group=…). */
function KeepQuery({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={{ pathname: to, search }} replace />;
}
