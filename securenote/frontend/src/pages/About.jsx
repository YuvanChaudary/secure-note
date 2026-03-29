import React from "react";
import { useNavigate } from "react-router-dom";

export default function About() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-white">
      <div className="max-w-4xl mx-auto px-6 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-4">
            About SecureNote
          </h1>
          <p className="text-xl text-slate-300">
            The ultimate secure note-taking application designed with privacy first.
          </p>
        </div>

        {/* Content Sections */}
        <div className="space-y-12">
          {/* Mission */}
          <section className="bg-slate-800 p-8 rounded-xl border border-slate-700 shadow-xl">
            <h2 className="text-3xl font-semibold mb-4 flex items-center space-x-3">
              <span className="text-blue-400">🎯</span>
              <span>Our Mission</span>
            </h2>
            <p className="text-slate-300 leading-relaxed text-lg">
              We believe privacy is a fundamental human right. In an era of constant data breaches and overreaching tech companies, SecureNote provides a safe haven for your personal thoughts, ideas, and sensitive information. We designed our systems so that your data remains exclusively yours.
            </p>
          </section>

          {/* Core Features */}
          <section>
            <h2 className="text-3xl font-semibold mb-6 flex items-center space-x-3">
              <span className="text-purple-400">✨</span>
              <span>Core Features</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 hover:border-blue-500 transition">
                <h3 className="text-xl font-bold text-blue-300 mb-2">Zero-Knowledge Encryption</h3>
                <p className="text-slate-400">
                  Your notes are encrypted directly on your device using AES-256 before they even reach our servers. We never receive your encryption keys, making it mathematically impossible for us (or anyone else) to read your data.
                </p>
              </div>
              <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 hover:border-purple-500 transition">
                <h3 className="text-xl font-bold text-purple-300 mb-2">AI Threat Detection</h3>
                <p className="text-slate-400">
                  Our advanced AI models constantly monitor account activity for anomalies. If a suspicious pattern is detected—like a login from an unusual location—you're instantly notified via WebSocket alerts.
                </p>
              </div>
              <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 hover:border-green-500 transition">
                <h3 className="text-xl font-bold text-green-300 mb-2">Two-Factor Authentication</h3>
                <p className="text-slate-400">
                  Add an extra layer of protection to your account natively. With 2FA enabled, your account becomes virtually impenetrable even if someone discovers your password.
                </p>
              </div>
              <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 hover:border-red-500 transition">
                <h3 className="text-xl font-bold text-red-300 mb-2">Rate Limiting & Anti-Bruteforce</h3>
                <p className="text-slate-400">
                  Our rigorous API security includes strict rate limiting and automated lockouts to prevent automated guessing and brute-force attacks against your account.
                </p>
              </div>
            </div>
          </section>

          {/* Technical Specs */}
          <section className="bg-slate-800 p-8 rounded-xl border border-slate-700 shadow-xl">
            <h2 className="text-3xl font-semibold mb-4 flex items-center space-x-3">
              <span className="text-slate-200">🛠️</span>
              <span>How It Works</span>
            </h2>
            <ul className="list-disc list-inside text-slate-300 space-y-3 ml-4 text-lg">
              <li>Passwords are hashed client-side before transmission, then hashed again on our backend using Argon2id.</li>
              <li>Authentication is managed through securely signed JWT tokens.</li>
              <li>Note titles and contents are symmetrically encrypted via the Web Crypto API.</li>
              <li>Real-time security updates are pushed over a secure encrypted WebSocket stream.</li>
            </ul>
          </section>
        </div>

        {/* Call to action */}
        <div className="mt-16 text-center">
          <button
            onClick={() => navigate("/")}
            className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-8 rounded-lg text-lg transition flex items-center justify-center mx-auto space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
