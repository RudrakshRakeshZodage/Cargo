import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import CargoAIChat from './components/CargoAIChat';
import DemoTourModal from './components/DemoTourModal';

import AIIntelligenceDashboard from './pages/AIIntelligenceDashboard';
import ShipmentsPage from './pages/ShipmentsPage';
import ShipmentDetailPage from './pages/ShipmentDetailPage';
import DocumentsPage from './pages/DocumentsPage';
import TasksPage from './pages/TasksPage';
import SettingsPage from './pages/SettingsPage';

function AppContent() {
  const { activeTab } = useApp();

  return (
    <div className="flex h-screen bg-[#F4F7FC] text-[#0A192F] overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Header />

        <main className="flex-1 pb-16">
          {activeTab === "ai-intelligence" && <AIIntelligenceDashboard />}
          {activeTab === "shipments" && <ShipmentsPage />}
          {activeTab === "shipment-detail" && <ShipmentDetailPage />}
          {activeTab === "documents" && <DocumentsPage />}
          {activeTab === "tasks" && <TasksPage />}
          {activeTab === "settings" && <SettingsPage />}
        </main>
      </div>

      {/* Floating Omnipresent CargoAI Chat Assistant */}
      <CargoAIChat />

      {/* Interactive Scenario Walkthrough Modal */}
      <DemoTourModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
