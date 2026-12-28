import { Navigate, Route, Routes } from 'react-router-dom';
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
        <Route path="vocabulary" element={<Vocabulary />} />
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
