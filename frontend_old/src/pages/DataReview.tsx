import React from 'react';
import { motion } from 'framer-motion';
import MainLayout from '../components/layout/MainLayout';

const DataReview: React.FC = () => {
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
            Data Review
          </motion.h1>
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center">
              <p className="text-xl text-base-content/70">Review and analyze your uploaded data here.</p>
            </div>
          </div>
        </div>
      </motion.div>
    </MainLayout>
  );
};

export default DataReview;
