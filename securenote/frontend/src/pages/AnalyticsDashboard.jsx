import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { getAccessToken } from "./Login";

export default function AnalyticsDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalNotes: 0,
    lastLogin: null,
    securityLevel: "HIGH",
    recentActivity: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const token = getAccessToken();
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

      // Fetch notes
      const notesResponse = await fetch(`${apiBaseUrl}/notes/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const notesData = notesResponse.ok ? await notesResponse.json() : [];

      // Fetch user info
      const userResponse = await fetch(`${apiBaseUrl}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const userData = userResponse.ok ? await userResponse.json() : {};

      setStats({
        totalNotes: Array.isArray(notesData) ? notesData.length : 0,
        lastLogin: userData.last_login || new Date(),
        securityLevel: userData.mfa_enabled ? "MAXIMUM" : "HIGH",
        recentActivity: [
          { type: "login", message: "Successfully logged in", time: "Now" },
          { type: "notes", message: `${notesData.length} encrypted notes available`, time: "Recent" },
          {
            type: "security",
            message: userData.mfa_enabled ? "2FA is enabled" : "2FA is not enabled",
            time: "Recent",
          },
        ],
      });
    } catch (err) {
      setError("Error fetching dashboard data");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-slate-950">
        <Sidebar />
        <div className="ml-64 flex-1 flex items-center justify-center">
          <p className="text-white">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950">
      <Sidebar />
      <main className="ml-64 flex-1 overflow-auto">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">Dashboard</h1>
            <p className="text-slate-400">Welcome back! Here's your security overview</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-900 border border-red-700 rounded-lg text-red-200">
              {error}
            </div>
          )}

          {/* Main Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Total Notes Card */}
            <div className="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-6 border border-blue-700 hover:border-blue-600 transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-200 text-sm mb-1">Total Encrypted Notes</p>
                  <p className="text-4xl font-bold text-white">{stats.totalNotes}</p>
                </div>
                <div className="bg-blue-700 p-4 rounded-lg">
                  <svg className="w-8 h-8 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
              <p className="text-blue-200 text-sm mt-4">All notes are end-to-end encrypted</p>
            </div>

            {/* Security Level Card */}
            <div className="bg-gradient-to-br from-green-900 to-green-800 rounded-lg p-6 border border-green-700 hover:border-green-600 transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-200 text-sm mb-1">Security Level</p>
                  <p className="text-3xl font-bold text-white">{stats.securityLevel}</p>
                </div>
                <div className="bg-green-700 p-4 rounded-lg">
                  <svg className="w-8 h-8 text-green-200" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>
              <p className="text-green-200 text-sm mt-4">
                {stats.securityLevel === "MAXIMUM" && "2FA enabled for maximum security"}
                {stats.securityLevel === "HIGH" && "Enable 2FA for maximum protection"}
              </p>
            </div>

            {/* Last Login Card */}
            <div className="bg-gradient-to-br from-purple-900 to-purple-800 rounded-lg p-6 border border-purple-700 hover:border-purple-600 transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-200 text-sm mb-1">Last Login</p>
                  <p className="text-lg font-bold text-white">Just now</p>
                </div>
                <div className="bg-purple-700 p-4 rounded-lg">
                  <svg
                    className="w-8 h-8 text-purple-200"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                    <path
                      fillRule="evenodd"
                      d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>
              <p className="text-purple-200 text-sm mt-4">Active session monitoring enabled</p>
            </div>
          </div>

          {/* Recent Activity Section */}
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-2xl font-semibold text-white mb-4">Recent Activity</h2>
            <div className="space-y-4">
              {stats.recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center space-x-4 pb-4 border-b border-slate-700 last:border-b-0 last:pb-0">
                  <div
                    className={`p-3 rounded-lg ${
                      activity.type === "login"
                        ? "bg-blue-900"
                        : activity.type === "notes"
                        ? "bg-green-900"
                        : "bg-purple-900"
                    }`}
                  >
                    {activity.type === "login" && (
                      <svg className="w-5 h-5 text-blue-300" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M3 3a1 1 0 00-1 1v12a1 1 0 001 1h12a1 1 0 001-1V4a1 1 0 00-1-1H3z" />
                      </svg>
                    )}
                    {activity.type === "notes" && (
                      <svg
                        className="w-5 h-5 text-green-300"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    )}
                    {activity.type === "security" && (
                      <svg
                        className="w-5 h-5 text-purple-300"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-semibold">{activity.message}</p>
                    <p className="text-slate-400 text-sm">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => navigate("/notes")}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>View All Notes</span>
            </button>
            <button
              onClick={() => navigate("/profile")}
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-4 px-6 rounded-lg transition flex items-center justify-center space-x-2"
            >
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                  clipRule="evenodd"
                />
              </svg>
              <span>Profile Settings</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
