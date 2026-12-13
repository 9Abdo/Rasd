import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { UploadPage } from '../pages/UploadPage/UploadPage';
import { ValidatePage } from '../pages/ValidatePage/ValidatePage';
import { ResultsPage } from '../pages/ResultsPage/ResultsPage';
import { ThresholdSimulatorPage } from '../pages/ThresholdSimulatorPage/ThresholdSimulatorPage';
import { CampaignStudioPage } from '../pages/CampaignStudioPage/CampaignStudioPage';
import { CampaignHistoryPage } from '../pages/CampaignHistoryPage/CampaignHistoryPage';
import { ModelPage } from '../pages/ModelPage/ModelPage';
import { AnalysesPage } from '../pages/AnalysesPage/AnalysesPage';
import { RouteGuard } from './RouteGuard';
import { LoginPage } from '../pages/LoginPage/LoginPage';
import { SettingsPage } from '../pages/SettingsPage/SettingsPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <RouteGuard>
        <AppShell />
      </RouteGuard>
    ),
    children: [
      {
        index: true,
        element: <UploadPage />,
      },
      {
        path: 'check',
        element: (
          <RouteGuard requiresFile>
            <ValidatePage />
          </RouteGuard>
        ),
      },
      {
        path: 'results/:id',
        element: (
          <RouteGuard requiresAnalysis>
            <ResultsPage />
          </RouteGuard>
        ),
      },
      {
        path: 'results/:id/simulate',
        element: (
          <RouteGuard requiresAnalysis>
            <ThresholdSimulatorPage />
          </RouteGuard>
        ),
      },
      {
        path: 'campaign',
        element: (
          <RouteGuard requiresAnalysis>
            <CampaignStudioPage />
          </RouteGuard>
        ),
      },
      {
        path: 'analyses',
        element: <AnalysesPage />,
      },
      {
        path: 'campaigns',
        element: <CampaignHistoryPage />,
      },
      {
        path: 'model',
        element: <ModelPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
