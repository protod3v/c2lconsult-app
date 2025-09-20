import React from 'react';
import { motion } from 'framer-motion';
import MainLayout from '../components/layout/MainLayout';
import { Settings as SettingsIcon, User, Bell, Database, Globe } from 'lucide-react';

const Settings: React.FC = () => {
  const settingsSections = [
    { icon: User, title: 'User Profile', description: 'Manage your account and profile settings' },
    { icon: Bell, title: 'Notifications', description: 'Configure email and app notifications' },
    { icon: Database, title: 'Data Management', description: 'Import, export, and manage your data' },
    { icon: Globe, title: 'API Settings', description: 'Configure API keys and integrations' }
  ];

  return (
    <MainLayout>
      <motion.div 
        className="min-h-screen bg-base-100"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="container mx-auto px-4 py-8">
          <motion.h1 
            className="text-4xl font-bold text-primary mb-8"
            initial={{ y: -20 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.4 }}
          >
            Settings
          </motion.h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {settingsSections.map((section, index) => (
              <motion.div
                key={section.title}
                className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -2 }}
              >
                <div className="card-body">
                  <section.icon className="h-8 w-8 text-primary mb-4" />
                  <h3 className="card-title text-base-content">{section.title}</h3>
                  <p className="text-base-content/70">{section.description}</p>
                  <div className="card-actions justify-end mt-4">
                    <button className="btn btn-primary btn-sm">Edit</button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </MainLayout>
  );
};

export default Settings;
