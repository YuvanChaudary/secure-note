import React from "react";
import { useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center">
      <div className="text-center px-4 max-w-3xl">
        <h1 className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-6">
          SecureNote
        </h1>
        <p className="text-2xl text-slate-300 mb-4">
          Zero-Knowledge Encrypted Notes
        </p>
        <p className="text-lg text-slate-400 mb-8 max-w-2xl mx-auto">
          Your notes are encrypted end-to-end with AES-256. Even we can't read them.
          AI-powered threat detection keeps you secure.
        </p>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate("/register")}
              className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-4 px-12 rounded-lg text-lg transition transform hover:scale-105"
            >
              Sign Up
            </button>
            <button
              onClick={() => navigate("/login")}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-4 px-12 rounded-lg text-lg transition transform hover:scale-105"
            >
              Login
            </button>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <div className="bg-slate-700 bg-opacity-50 p-6 rounded-lg">
            <div className="text-3xl mb-2">🔐</div>
            <h3 className="text-xl font-bold text-blue-300 mb-2">
              Zero-Knowledge
            </h3>
            <p className="text-slate-400">
              Encrypted on your device. Your key, your control.
            </p>
          </div>
          <div className="bg-slate-700 bg-opacity-50 p-6 rounded-lg">
            <div className="text-3xl mb-2">🤖</div>
            <h3 className="text-xl font-bold text-purple-300 mb-2">
              AI Protection
            </h3>
            <p className="text-slate-400">
              Anomaly detection keeps threats at bay.
            </p>
          </div>
          <div className="bg-slate-700 bg-opacity-50 p-6 rounded-lg">
            <div className="text-3xl mb-2">⚡</div>
            <h3 className="text-xl font-bold text-green-300 mb-2">
              Instant Sync
            </h3>
            <p className="text-slate-400">
              Real-time WebSocket alerts for your security.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
