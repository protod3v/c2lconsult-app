import React from 'react';
import { 
  UploadOutlined, 
  DatabaseOutlined, 
  DashboardOutlined, 
  SettingOutlined,
  RocketOutlined
} from '@ant-design/icons';
import { Menu } from 'antd';
import { useNavigate } from 'react-router-dom';

const Sidebar: React.FC = () => {
  const navigate = useNavigate();

  const menuItems = [
    {
      key: 'upload',
      icon: <UploadOutlined />,
      label: 'Upload',
      onClick: () => navigate('/upload')
    },
    {
      key: 'roadmap',
      icon: <RocketOutlined />,
      label: 'Project Roadmap',
      onClick: () => navigate('/roadmap')
    },
    {
      key: 'data',
      icon: <DatabaseOutlined />,
      label: 'Data Review',
      onClick: () => navigate('/data')
    },
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
      onClick: () => navigate('/dashboard')
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: 'Settings',
      onClick: () => navigate('/settings')
    }
  ];

  return (
    <div className="w-64 bg-gray-800 text-white h-screen fixed left-0 top-0">
      <div className="p-4 text-xl font-bold border-b border-gray-700">
        C2L Consult
      </div>
      <Menu 
        theme="dark" 
        mode="inline" 
        className="bg-gray-800"
        items={menuItems}
      />
    </div>
  );
};

export default Sidebar;
