import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { getAccessToken } from "./Login";

export default function Profile() {
  const navigate = useNavigate();
  const [userInfo, setUserInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswordForm, setShowPasswordForm] = useState(false);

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

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError("New passwords do not match");
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    const token = getAccessToken();
    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      const response = await fetch(`${apiBaseUrl}/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: passwordForm.currentPassword,
          new_password: passwordForm.newPassword,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.detail || "Failed to change password");
        return;
      }

      setSuccessMessage("Password changed successfully!");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setShowPasswordForm(false);
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setError("Error changing password");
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
            <h1 className="text-4xl font-bold text-white mb-2">Profile Settings</h1>
            <p className="text-slate-400">Manage your account and security preferences</p>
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

          {/* User Information Section */}
          {userInfo && (
            <>
              {/* Account Information */}
              <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
                <h2 className="text-2xl font-semibold text-white mb-4">Account Information</h2>
                <div className="space-y-4">
                  <div>
                    <label className="text-slate-400 text-sm block mb-1">Username</label>
                    <p className="text-white text-lg font-medium">{userInfo.username}</p>
                  </div>
                  <div>
                    <label className="text-slate-400 text-sm block mb-1">Email Address</label>
                    <p className="text-white text-lg font-medium">{userInfo.email}</p>
                  </div>
                  <div>
                    <label className="text-slate-400 text-sm block mb-1">Account Created</label>
                    <p className="text-white text-lg font-medium">
                      {new Date(userInfo.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Security Section */}
              <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
                <h2 className="text-2xl font-semibold text-white mb-4">Security Settings</h2>

                {/* MFA Status */}
                <div className="mb-6 pb-6 border-b border-slate-700">
                  <h3 className="text-white font-semibold mb-3">Two-Factor Authentication</h3>
                  <div className="flex items-center justify-between bg-slate-700 p-4 rounded-lg">
                    <div>
                      <p className="text-white">Status</p>
                      <p className="text-slate-400 text-sm">
                        {userInfo.mfa_enabled ? "Enabled" : "Disabled"}
                      </p>
                    </div>
                    <span
                      className={`px-4 py-2 rounded-lg font-semibold ${
                        userInfo.mfa_enabled
                          ? "bg-green-700 text-green-100"
                          : "bg-yellow-700 text-yellow-100"
                      }`}
                    >
                      {userInfo.mfa_enabled ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                {/* Change Password */}
                <div>
                  <h3 className="text-white font-semibold mb-3">Password Management</h3>
                  {!showPasswordForm ? (
                    <button
                      onClick={() => {
                        setShowPasswordForm(true);
                        setError("");
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition"
                    >
                      Change Password
                    </button>
                  ) : (
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div>
                        <label className="text-slate-400 text-sm block mb-2">Current Password</label>
                        <input
                          type="password"
                          value={passwordForm.currentPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              currentPassword: e.target.value,
                            })
                          }
                          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                          placeholder="Enter current password"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm block mb-2">New Password</label>
                        <input
                          type="password"
                          value={passwordForm.newPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              newPassword: e.target.value,
                            })
                          }
                          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                          placeholder="Enter new password"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 text-sm block mb-2">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          value={passwordForm.confirmPassword}
                          onChange={(e) =>
                            setPasswordForm({
                              ...passwordForm,
                              confirmPassword: e.target.value,
                            })
                          }
                          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                          placeholder="Confirm new password"
                          required
                        />
                      </div>
                      <div className="flex space-x-3">
                        <button
                          type="submit"
                          className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-6 rounded-lg transition"
                        >
                          Update Password
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowPasswordForm(false);
                            setPasswordForm({
                              currentPassword: "",
                              newPassword: "",
                              confirmPassword: "",
                            });
                            setError("");
                          }}
                          className="bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 px-6 rounded-lg transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
