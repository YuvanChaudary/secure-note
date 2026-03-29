import React, { useState } from "react";

export default function MFA() {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async () => {
    setError("");
    if (token.length !== 6 || !/^\d+$/.test(token)) {
      setError("Please enter a valid 6-digit code");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        "http://localhost:8000/auth/mfa-verify",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
        }
      );

      if (response.ok) {
        window.location.href = "/dashboard";
      } else {
        setError("Invalid MFA code. Please try again.");
      }
    } catch (err) {
      setError("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-700 bg-opacity-50 p-6 rounded-lg border border-slate-600">
      <h2 className="text-2xl font-bold text-blue-300 mb-4">Two-Factor Authentication</h2>

      {error && (
        <div className="bg-red-500 bg-opacity-20 border border-red-500 text-red-300 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <p className="text-slate-300 mb-4">
        Enter the 6-digit code from your authenticator app
      </p>

      <input
        type="text"
        value={token}
        onChange={(e) => setToken(e.target.value.slice(0, 6))}
        maxLength="6"
        className="w-32 px-4 py-2 bg-slate-600 border border-slate-500 rounded text-white text-center text-2xl letter-spacing tracking-widest focus:outline-none focus:border-blue-400 font-mono"
        placeholder="000000"
      />

      <button
        onClick={handleVerify}
        disabled={loading || token.length !== 6}
        className="ml-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:from-slate-500 disabled:to-slate-600 text-white font-bold py-2 px-6 rounded transition"
      >
        {loading ? "Verifying..." : "Verify"}
      </button>
    </div>
  );
}
