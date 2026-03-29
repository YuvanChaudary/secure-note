import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [options, setOptions] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(null);
  
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleFetchOptions = async (e) => {
    e.preventDefault();
    setError("");
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${apiBaseUrl}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (data.options) {
        setOptions(data);
        setStep(2);
      } else {
        setError(data.detail || "Email not found");
      }
    } catch (err) {
      setError("Server error");
    }
  };

  const handleSelectMethod = async (method) => {
    setSelectedMethod(method);
    if (method === "email_mfa") {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      await fetch(`${apiBaseUrl}/auth/forgot-password/send-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      setMessage("A verification code has been sent to your email.");
    }
    setStep(3);
  };

  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    setError("");
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
    
    let endpoint = selectedMethod === "security_question" 
      ? "/auth/forgot-password/verify-security" 
      : "/auth/forgot-password/verify-mfa";
      
    let body = selectedMethod === "security_question"
      ? { email, security_answer: securityAnswer, new_password: newPassword }
      : { email, code: mfaCode, new_password: newPassword };

    try {
      const res = await fetch(`${apiBaseUrl}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (res.ok) {
        setMessage("Password reset successfully. Redirecting to login...");
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(data.detail || "Verification failed");
      }
    } catch (err) {
      setError("Server error");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-slate-900 p-10 rounded-2xl shadow-2xl border border-slate-700">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-white">Reset Password</h2>
        </div>

        {error && <div className="bg-red-500/20 border border-red-500 text-red-100 p-3 rounded">{error}</div>}
        {message && <div className="bg-green-500/20 border border-green-500 text-green-100 p-3 rounded">{message}</div>}

        {step === 1 && (
          <form className="mt-8 space-y-6" onSubmit={handleFetchOptions}>
            <div>
              <label className="sr-only">Email address</label>
              <input
                type="email"
                required
                className="appearance-none rounded relative block w-full px-3 py-3 border border-slate-600 bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Enter your registered @gmail.com email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Continue
            </button>
          </form>
        )}

        {step === 2 && (
          <div className="mt-8 space-y-4">
            <p className="text-white text-center mb-4">Choose a verification method:</p>
            <button
              onClick={() => handleSelectMethod("security_question")}
              className="w-full flex justify-center py-3 px-4 border border-slate-600 rounded-md text-white hover:bg-slate-800 transition"
            >
              Answer Security Question
            </button>
            <button
              onClick={() => handleSelectMethod("email_mfa")}
              className="w-full flex justify-center py-3 px-4 border border-slate-600 rounded-md text-white hover:bg-slate-800 transition"
            >
              Send code to Email
            </button>
          </div>
        )}

        {step === 3 && (
          <form className="mt-8 space-y-6" onSubmit={handleVerifyAndReset}>
            {selectedMethod === "security_question" && (
              <>
                <div className="bg-slate-800 p-3 rounded border border-slate-600 text-slate-300">
                  <p className="text-sm font-bold text-slate-400">Security Question:</p>
                  <p>{options?.security_question}</p>
                </div>
                <input
                  type="text"
                  required
                  className="appearance-none rounded relative block w-full px-3 py-3 border border-slate-600 bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="Your Answer"
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                />
              </>
            )}

            {selectedMethod === "email_mfa" && (
              <input
                type="text"
                required
                className="appearance-none rounded relative block w-full px-3 py-3 border border-slate-600 bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Enter 6-digit Code from Email"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
              />
            )}

            <input
              type="password"
              required
              className="appearance-none rounded relative block w-full px-3 py-3 border border-slate-600 bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="Enter New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <button
              type="submit"
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
            >
              Reset Password
            </button>
          </form>
        )}

        <div className="text-center mt-4">
          <button onClick={() => navigate("/login")} className="font-medium text-blue-400 hover:text-blue-300 text-sm">
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}
