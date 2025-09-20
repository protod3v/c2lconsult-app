import React from 'react';
import { motion } from 'framer-motion';
import MainLayout from '../components/layout/MainLayout';
import { BarChart3, FileText, Database, AlertTriangle } from 'lucide-react';

const Dashboard: React.FC = () => {
  const stats = [
    { icon: BarChart3, title: 'Total Files', value: '12', color: 'info' },
    { icon: FileText, title: 'Processed', value: '10', color: 'success' },
    { icon: Database, title: 'Pending', value: '2', color: 'warning' },
    { icon: AlertTriangle, title: 'Errors', value: '0', color: 'error' }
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
            Dashboard
          </motion.h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.title}
                className={`card bg-base-100 shadow-xl border-l-4 border-${stat.color}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <div className="card-body">
                  <stat.icon className={`h-8 w-8 text-${stat.color}`} />
                  <h3 className="card-title text-base-content">{stat.title}</h3>
                  <p className={`text-3xl font-bold text-${stat.color}`}>{stat.value}</p>
                </div>
              </motion.div>
            ))}
          </div>
          <motion.div 
            className="card bg-base-100 shadow-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <div className="card-body">
              <h2 className="card-title">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button className="btn btn-primary">Upload New Data</button>
                <button className="btn btn-info">View Reports</button>
                <button className="btn btn-success">Export Analysis</button>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </MainLayout>
  );
};

export default Dashboard;
