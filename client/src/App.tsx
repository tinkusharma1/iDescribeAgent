import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AgentExplorer from './pages/AgentExplorer';
import AgentDetails from './pages/AgentDetails';
import WorkflowViewer from './pages/WorkflowViewer';
import ArchitectureViewer from './pages/ArchitectureViewer';
import DocumentationCenter from './pages/DocumentationCenter';
import WorkspaceDashboard from './pages/WorkspaceDashboard';
import ProjectList from './pages/ProjectList';
import ProjectView from './pages/ProjectView';
import VersionHistory from './pages/VersionHistory';
import AgentRepository from './pages/AgentRepository';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<WorkspaceDashboard />} />
          <Route path="quick-analysis" element={<Dashboard />} />
          <Route path="projects" element={<ProjectList />} />
          <Route path="projects/new" element={<ProjectList />} />
          <Route path="projects/:id" element={<ProjectView />} />
          <Route path="projects/:id/versions" element={<VersionHistory />} />
          <Route path="repository" element={<AgentRepository />} />
          <Route path="agents" element={<AgentExplorer />} />
          <Route path="agents/:id" element={<AgentDetails />} />
          <Route path="workflow" element={<WorkflowViewer />} />
          <Route path="architecture" element={<ArchitectureViewer />} />
          <Route path="documentation" element={<DocumentationCenter />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
