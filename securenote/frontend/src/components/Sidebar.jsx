import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getAccessToken } from "../pages/Login";

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("passwordKey");
    sessionStorage.removeItem("salt");
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path ? "bg-blue-600" : "";

  return (
    <aside className="w-64 bg-slate-900 text-white h-screen fixed left-0 top-0 shadow-lg">
      {/* Logo Section */}
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-2xl font-bold text-blue-400">SecureNote</h1>
        <p className="text-sm text-slate-400">Zero-Knowledge Encryption</p>
      </div>

      {/* Navigation Menu */}
      <nav className="mt-8 px-4 space-y-2">
        {/* Dashboard */}
        <button
          onClick={() => navigate("/dashboard")}
          className={`w-full text-left px-4 py-3 rounded-lg transition ${isActive(
            "/dashboard"
          )} hover:bg-slate-700 flex items-center space-x-3`}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4z" />
            <path d="M3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6z" />
            <path d="M14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
          </svg>
          <span>Dashboard</span>
        </button>

        {/* Notes */}
        <button
          onClick={() => navigate("/notes")}
          className={`w-full text-left px-4 py-3 rounded-lg transition ${isActive(
            "/notes"
          )} hover:bg-slate-700 flex items-center space-x-3`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>Notes</span>
        </button>

        {/* Profile Settings */}
        <button
          onClick={() => navigate("/profile")}
          className={`w-full text-left px-4 py-3 rounded-lg transition ${isActive(
            "/profile"
          )} hover:bg-slate-700 flex items-center space-x-3`}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
              clipRule="evenodd"
            />
          </svg>
          <span>Profile</span>
        </button>

        {/* Security Settings */}
        <button
          onClick={() => navigate("/security")}
          className={`w-full text-left px-4 py-3 rounded-lg transition ${isActive(
            "/security"
          )} hover:bg-slate-700 flex items-center space-x-3`}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
              clipRule="evenodd"
            />
          </svg>
          <span>Security</span>
        </button>

        {/* Activity Settings */}
        <button
          onClick={() => navigate("/activity")}
          className={`w-full text-left px-4 py-3 rounded-lg transition ${isActive(
            "/activity"
          )} hover:bg-slate-700 flex items-center space-x-3`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Activity</span>
        </button>
      </nav>

      {/* Bottom Section with Logout */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700">
        <button
          onClick={handleLogout}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center space-x-2"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M3 3a1 1 0 00-1 1v12a1 1 0 001 1h12a1 1 0 001-1V4a1 1 0 00-1-1H3zm11 4.414l-4.293 4.293a1 1 0 01-1.414-1.414L12.586 7H9a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V7.414z"
              clipRule="evenodd"
            />
          </svg>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
