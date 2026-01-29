import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-6 sm:px-8 sm:py-6 lg:px-8 lg:py-6">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
              <h1 className="text-center text-3xl font-extrabold text-gray-900 mb-6">
                AISP - 医患对话培训系统
              </h1>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Layout;