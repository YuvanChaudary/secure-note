import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { deriveKey, decrypt } from "../crypto/crypto";

let accessTokenMemory = null;
let passwordMemory = null;
let saltMemory = null;

export function getAccessToken() {
  return accessTokenMemory || sessionStorage.getItem("accessToken");
}

export function getPasswordMemory() {
  return passwordMemory || sessionStorage.getItem("passwordKey");
}

export function getSaltMemory() {
  return saltMemory || sessionStorage.getItem("salt");
}

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      const response = await fetch(`${apiBaseUrl}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.detail || "Login failed");
        return;
      }

      let masterKeyToStore = password;
      if (data.user && data.user.encrypted_master_key) {
        try {
          const kek = await deriveKey(password, data.user.salt);
          const dekStr = await decrypt(data.user.encrypted_master_key, kek);
          masterKeyToStore = dekStr;
        } catch (e) {
          console.error("Failed to decrypt master key", e);
        }
      }

      // Store JWT and credentials in memory only (never localStorage).
      // Use sessionStorage to survive page refresh
      accessTokenMemory = data.access_token;
      passwordMemory = masterKeyToStore;
      saltMemory = data.user.salt;

      sessionStorage.setItem("accessToken", accessTokenMemory);
      sessionStorage.setItem("passwordKey", passwordMemory);
      sessionStorage.setItem("salt", saltMemory);

      // Redirect to dashboard
      navigate("/dashboard");
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center px-4">
      <div className="bg-slate-700 bg-opacity-50 p-8 rounded-lg shadow-lg max-w-md w-full">
        <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-6 text-center">
          SecureNote
        </h1>
        <h2 className="text-xl text-slate-200 mb-6 text-center">Sign In</h2>

        {error && (
          <div className="bg-red-500 bg-opacity-20 border border-red-500 text-red-300 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2 bg-slate-600 border border-slate-500 rounded text-white placeholder-slate-400 focus:outline-none focus:border-blue-400"
              placeholder="Enter username"
              required
            />
          </div>

          <div>
            <label className="block text-slate-300 text-sm font-bold mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 bg-slate-600 border border-slate-500 rounded text-white placeholder-slate-400 focus:outline-none focus:border-blue-400"
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:from-slate-500 disabled:to-slate-600 text-white font-bold py-2 px-4 rounded transition"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="flex justify-between items-center mt-4">
          <button
            type="button"
            onClick={() => navigate("/forgot-password")}
            className="text-sm text-purple-400 hover:text-purple-300"
          >
            Forgot Password?
          </button>
        </div>

        <p className="text-slate-400 text-center mt-4">
          Don't have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/register")}
            className="text-blue-400 hover:text-blue-300 cursor-pointer bg-none border-none p-0 font-inherit"
          >
            Create one
          </button>
        </p>
      </div>
    </div>
  );
}
