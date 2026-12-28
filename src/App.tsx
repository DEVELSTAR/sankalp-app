import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { api } from './services/api';
import { SankalpOverviewResponse } from './types';
import Layout from './components/Layout';
import EditItemModal, { EditingTarget } from './components/EditItemModal';
import HomePage from './pages/HomePage';
import TrackPage from './pages/TrackPage';
import SankalpsPage from './pages/SankalpsPage';
import NotesPage from './pages/NotesPage';
import CategoriesPage from './pages/CategoriesPage';

function AppShell() {
  const [overview, setOverview] = useState<SankalpOverviewResponse | null>(null);
  const [editingTarget, setEditingTarget] = useState<EditingTarget | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshAll = useCallback(async () => {
    const res = await api.getSankalpsOverview();
    setOverview(res);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const activeSankalps = (overview?.sankalps || []).filter((s) => s.status === 'ACTIVE');

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/track" element={<TrackPage />} />
        <Route
          path="/sankalps"
          element={
            <SankalpsPage
              onEditTarget={setEditingTarget}
              onRefreshParent={refreshAll}
              refreshKey={refreshKey}
            />
          }
        />
        <Route
          path="/notes"
          element={<NotesPage />}
        />
        <Route
          path="/categories"
          element={<CategoriesPage onRefreshParent={refreshAll} />}
        />
      </Routes>

      <EditItemModal
        target={editingTarget}
        activeSankalps={activeSankalps}
        onClose={() => setEditingTarget(null)}
        onSaveSankalp={async (id, payload) => {
          await api.updateSankalp(id, payload);
          await refreshAll();
        }}
        onSaveTask={async (id, payload) => {
          await api.updateTask(id, payload);
          await refreshAll();
        }}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </ThemeProvider>
  );
}
