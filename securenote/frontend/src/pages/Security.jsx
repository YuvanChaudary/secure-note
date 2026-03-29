import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { getAccessToken } from "./Login";

export default function Security() {
  const navigate = useNavigate();
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [mfaToggling, setMfaToggling] = useState(false);

  useEffect(() => {
    fetchUserInfo();
  }, []);

  const fetchUserInfo = async () => {
    const token = getAccessToken();
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      const response = await fetch(`${apiBaseUrl}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setError("Failed to fetch user information");
        return;
      }

      const data = await response.json();
      setUserInfo(data);
    } catch (err) {
      setError("Error fetching user information");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMFA = async () => {
    const token = getAccessToken();
    setMfaToggling(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      const response = await fetch(`${apiBaseUrl}/auth/mfa/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.detail || "Failed to toggle MFA");
        return;
      }

      const data = await response.json();
      setUserInfo({
        ...userInfo,
        mfa_enabled: data.mfa_enabled,
      });

      setSuccessMessage(
        data.mfa_enabled
          ? "Two-Factor Authentication has been enabled"
          : "Two-Factor Authentication has been disabled"
      );
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError("Error toggling MFA");
    } finally {
      setMfaToggling(false);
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
        <div className="p-8 max-w-4xl">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">Security Settings</h1>
            <p className="text-slate-400">Manage your security and authentication preferences</p>
          </div>

          {/* Success Message */}
          {successMessage && (
            <div className="mb-4 p-4 bg-green-900 border border-green-700 rounded-lg text-green-200">
              {successMessage}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-900 border border-red-700 rounded-lg text-red-200">
              {error}
            </div>
          )}

          {/* Two-Factor Authentication */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <h2 className="text-2xl font-semibold text-white mb-4">Two-Factor Authentication (2FA)</h2>
            <p className="text-slate-400 mb-6">
              Two-Factor Authentication adds an extra layer of security to your account by requiring a second
              verification method in addition to your password.
            </p>

            {userInfo && (
              <div className="bg-slate-700 rounded-lg p-4 mb-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-semibold mb-1">Status</p>
                  <p className="text-slate-400">
                    {userInfo.mfa_enabled
                      ? "Two-Factor Authentication is currently enabled"
                      : "Two-Factor Authentication is currently disabled"}
                  </p>
                </div>
                <span
                  className={`px-4 py-2 rounded-lg font-semibold ${
                    userInfo.mfa_enabled
                      ? "bg-green-700 text-green-100"
                      : "bg-yellow-700 text-yellow-100"
                  }`}
                >
                  {userInfo.mfa_enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
            )}

            <button
              onClick={handleToggleMFA}
              disabled={mfaToggling}
              className={`${
                userInfo?.mfa_enabled
                  ? "bg-red-600 hover:bg-red-700 disabled:bg-red-700"
                  : "bg-green-600 hover:bg-green-700 disabled:bg-green-700"
              } text-white font-semibold py-2 px-6 rounded-lg transition`}
            >
              {mfaToggling ? "Processing..." : userInfo?.mfa_enabled ? "Disable 2FA" : "Enable 2FA"}
            </button>
          </div>

          {/* Active Sessions */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <h2 className="text-2xl font-semibold text-white mb-4">Active Sessions</h2>
            <div className="space-y-3">
              <div className="bg-slate-700 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="bg-green-600 p-2 rounded-lg">
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-white font-semibold">Current Session</p>
                    <p className="text-slate-400 text-sm">All activity in this session</p>
                  </div>
                </div>
                <span className="text-green-400 text-sm font-semibold">Active Now</span>
              </div>
            </div>
          </div>

          {/* Security Tips */}
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-2xl font-semibold text-white mb-4 flex items-center space-x-2">
              <svg className="w-6 h-6 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <span>Security Tips</span>
            </h2>
            <ul className="space-y-3 text-slate-300">
              <li className="flex items-start space-x-3">
                <svg className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Use a strong, unique password that you don't use elsewhere</span>
              </li>
              <li className="flex items-start space-x-3">
                <svg className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Enable Two-Factor Authentication for maximum security</span>
              </li>
              <li className="flex items-start space-x-3">
                <svg className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Regularly review your active sessions and log out unused ones</span>
              </li>
              <li className="flex items-start space-x-3">
                <svg className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>All notes are encrypted with zero-knowledge encryption</span>
              </li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
