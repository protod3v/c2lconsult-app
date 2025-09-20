import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Upload, BarChart3, Database, LayoutDashboard, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    {
      key: 'upload',
      icon: Upload,
      label: 'Upload',
      path: '/upload'
    },
    {
      key: 'roadmap',
      icon: BarChart3,
      label: 'Project Roadmap',
      path: '/roadmap'
    },
    {
      key: 'data',
      icon: Database,
      label: 'Data Review',
      path: '/data'
    },
    {
      key: 'dashboard',
      icon: LayoutDashboard,
      label: 'Dashboard',
      path: '/dashboard'
    },
    {
      key: 'settings',
      icon: Settings,
      label: 'Settings',
      path: '/settings'
    }
  ];

  return (
    <ul className="menu p-4 w-80 min-h-full bg-base-200 text-base-content">
      <li className="menu-title text-xl font-bold mb-4">
        <span className="text-primary">C2L Consult</span>
      </li>
      {menuItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <motion.li 
            key={item.key}
            whileHover={{ x: 4, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
            className={isActive ? 'active' : ''}
          >
            <a 
              onClick={() => navigate(item.path)}
              className={`text-lg ${isActive ? 'bg-primary text-primary-content' : 'hover:bg-base-300'}`}
            >
              <item.icon className="h-5 w-5 mr-3" />
              {item.label}
            </a>
          </motion.li>
        );
      })}
    </ul>
  );
};

export default Sidebar;
