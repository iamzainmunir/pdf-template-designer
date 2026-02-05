import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DesignerPage } from '@/pages/DesignerPage';
import { TemplateListPage } from '@/pages/TemplateListPage';
import { ViewTemplatePage } from '@/pages/ViewTemplatePage';
import { AssetsPage } from '@/pages/AssetsPage';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DesignerPage />} />
          <Route path="/templates" element={<TemplateListPage />} />
          <Route path="/public" element={<TemplateListPage defaultTab="public" />} />
          <Route path="/view/:id" element={<ViewTemplatePage />} />
          <Route path="/assets" element={<AssetsPage />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
