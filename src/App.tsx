import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { ScannerPage } from './pages/ScannerPage';
import { BuyOrPassPage } from './pages/BuyOrPassPage';
import { InventoryPage } from './pages/InventoryPage';
import { MarketPage } from './pages/MarketPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ListingsPage } from './pages/ListingsPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { AssistantPage } from './pages/AssistantPage';
import { PricingPage } from './pages/PricingPage';
import { SettingsPage } from './pages/SettingsPage';

const ActiveView: React.FC = () => {
  const { route } = useApp();

  switch (route) {
    case 'dashboard':
      return <DashboardPage />;
    case 'scanner':
      return <ScannerPage />;
    case 'buy-or-pass':
      return <BuyOrPassPage />;
    case 'inventory':
      return <InventoryPage />;
    case 'market':
      return <MarketPage />;
    case 'collections':
      return <CollectionsPage />;
    case 'listings':
      return <ListingsPage />;
    case 'calculator':
      return <CalculatorPage />;
    case 'assistant':
      return <AssistantPage />;
    case 'pricing':
      return <PricingPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell>
          <ActiveView />
        </AppShell>
      </AppProvider>
    </ErrorBoundary>
  );
}
