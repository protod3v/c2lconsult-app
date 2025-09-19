import React from 'react';
import type { ReactNode } from 'react';
import Sidebar from './Sidebar';
import { Layout } from 'antd';

const { Content } = Layout;

interface MainLayoutProps {
  children: ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <Layout className="min-h-screen">
      <Sidebar />
      <Layout className="ml-64">
        <Content className="p-6 bg-gray-100">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
