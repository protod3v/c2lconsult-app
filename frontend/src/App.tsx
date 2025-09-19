import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import UploadPage from './pages/UploadPage';
import RoadmapPage from './pages/RoadmapPage';

const App: React.FC = () => {
  return (
    <ConfigProvider>
      <Router>
        <Routes>
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/" element={<Navigate to="/upload" replace />} />
        </Routes>
      </Router>
    </ConfigProvider>
  );
};

export default App;
