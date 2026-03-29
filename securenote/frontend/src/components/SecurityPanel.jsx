import React, { useState, useEffect } from "react";

export default function SecurityPanel() {
  const [alerts, setAlerts] = useState([]);
  const [showDetails, setShowDetails] = useState(null);

  useEffect(() => {
    fetchAlerts();
    // Refresh alerts every 30 seconds
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8000/security/alerts", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok) {
        setAlerts(data.alerts);
      }
    } catch (err) {
      console.error("Failed to fetch alerts:", err);
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case "HIGH":
        return "bg-red-900 border-red-500 text-red-200";
      case "MEDIUM":
        return "bg-yellow-900 border-yellow-500 text-yellow-200";
      case "LOW":
      default:
        return "bg-green-900 border-green-500 text-green-200";
    }
  };

  const getRiskIcon = (level) => {
    switch (level) {
      case "HIGH":
        return "🚨";
      case "MEDIUM":
        return "⚠️";
      case "LOW":
      default:
        return "✓";
    }
  };

  return (
    <div className="bg-slate-700 bg-opacity-50 rounded-lg p-6 border border-slate-600">
      <h2 className="text-2xl font-bold text-purple-300 mb-6">Security Monitor</h2>

      {alerts.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-green-300 text-lg font-semibold">✓ All Clear</p>
          <p className="text-slate-400 text-sm mt-2">No suspicious activity detected</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`border rounded-lg overflow-hidden transition cursor-pointer ${getRiskColor(alert.risk_level)}`}
              onClick={() =>
                setShowDetails(showDetails === alert.id ? null : alert.id)
              }
            >
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{getRiskIcon(alert.risk_level)}</span>
                  <div className="flex-1">
                    <h3 className="font-semibold">
                      {alert.type.replace(/_/g, " ").toUpperCase()}
                    </h3>
                    <p className="text-sm opacity-90 mt-1">{alert.message}</p>
                    <p className="text-xs opacity-75 mt-2">
                      {new Date(alert.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-lg font-bold">{alert.risk_level}</span>
                </div>

                {showDetails === alert.id && (
                  <div className="mt-3 pt-3 border-t border-opacity-30 border-current">
                    <p className="text-xs opacity-80">
                      Alert ID: {alert.id}
                      <br />
                      Type: {alert.type}
                      <br />
                      Risk Level: {alert.risk_level}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={fetchAlerts}
        className="mt-6 w-full bg-slate-600 hover:bg-slate-500 text-slate-200 font-semibold py-2 px-4 rounded transition text-sm"
      >
        Refresh
      </button>
    </div>
  );
}
