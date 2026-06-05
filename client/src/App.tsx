import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AgentExplorer from './pages/AgentExplorer';
import AgentDetails from './pages/AgentDetails';
import WorkflowViewer from './pages/WorkflowViewer';
import ArchitectureViewer from './pages/ArchitectureViewer';
import DocumentationCenter from './pages/DocumentationCenter';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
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
