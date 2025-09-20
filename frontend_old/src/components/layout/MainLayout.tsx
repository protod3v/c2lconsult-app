import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Bell, Search, User, LogOut, Menu } from 'lucide-react';
import Sidebar from './Sidebar';

interface MainLayoutProps {
  children: ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="drawer lg:drawer-open min-h-screen bg-base-100">
      <input id="my-drawer-2" type="checkbox" className="drawer-toggle" />
      
      {/* Navbar */}
      <div className="navbar bg-base-100 shadow-lg sticky top-0 z-50">
        <div className="navbar-start">
          <label htmlFor="my-drawer-2" className="btn btn-ghost btn-circle lg:hidden">
            <Menu className="h-5 w-5" />
          </label>
          <motion.div 
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="font-bold text-xl text-primary">C2L</div>
            <span className="text-sm font-normal text-base-content/70">Consult</span>
          </motion.div>
        </div>
        
        <div className="navbar-center hidden md:flex">
          <div className="form-control">
            <div className="input-group">
              <input type="text" placeholder="Search..." className="input input-bordered w-64" />
              <button className="btn btn-square btn-ghost">
                <Search className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
        
        <div className="navbar-end">
          <motion.div
            className="dropdown dropdown-end"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <label tabIndex={0} className="btn btn-ghost btn-circle">
              <div className="indicator">
                <Bell className="h-5 w-5" />
                <span className="badge badge-xs badge-primary indicator-item"></span>
              </div>
            </label>
            <div tabIndex={0} className="mt-3 card card-compact dropdown-content z-30 shadow bg-base-100 w-52">
              <div className="card-body">
                <span className="font-bold text-lg">Notifications</span>
                <span className="text-xs">You have new notifications</span>
                <div className="card-actions">
                  <button className="btn btn-primary btn-sm">View All</button>
                </div>
              </div>
            </div>
          </motion.div>
          
          <motion.div
            className="dropdown dropdown-end"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <label tabIndex={0} className="btn btn-ghost btn-circle avatar">
              <div className="w-10 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
                <img src="https://daisyui.com/images/stock/photo-1534528741775-53994a69daeb.jpg" alt="User avatar" />
              </div>
            </label>
            <ul tabIndex={0} className="menu menu-sm dropdown-content mt-3 z-30 p-2 shadow bg-base-100 rounded-box w-52">
              <li>
                <a className="justify-between">
                  Profile
                  <span className="badge">New</span>
                </a>
              </li>
              <li><a>Settings</a></li>
              <li><a>Logout</a></li>
            </ul>
          </motion.div>
        </div>
      </div>

      <div className="drawer-content">
        <main className="p-6">
          {children}
        </main>
      </div>
      
      <div className="drawer-side">
        <label htmlFor="my-drawer-2" aria-label="close sidebar" className="drawer-overlay"></label>
        <Sidebar />
      </div>
    </div>
  );
};

export default MainLayout;
