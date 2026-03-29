import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { getAccessToken } from "./Login";

export default function UserActivity() {
  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [order, setOrder] = useState("desc");

  useEffect(() => {
    fetchActivities();
    
    // Setup WebSocket for live updates
    const token = getAccessToken();
    if (!token) return;
    
    // Match the backend WS route from websocket.py: /ws/alerts/{token}
    const wsUrl = import.meta.env.VITE_WS_BASE_URL || "ws://localhost:8000";
    const ws = new WebSocket(`${wsUrl}/ws/alerts/${token}`);
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "alert" && data.alert?.type === "login_attempt") {
        // Fetch fresh list to respect sorting logic, or prepend based on current `order`
        fetchActivities();
      }
    };
    
    return () => {
      if (ws.readyState === 1) {
        ws.close();
      }
    };
  }, [order]);

  const fetchActivities = async () => {
    const token = getAccessToken();
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

      const response = await fetch(`${apiBaseUrl}/auth/activities?order=${order}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user activity");
      }

      const data = await response.json();
      setActivities(data);
    } catch (err) {
      setError(err.message || "Error fetching dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const handleOrderChange = (e) => {
    setOrder(e.target.value);
  };

  return (
    <div className="flex h-screen bg-slate-950">
      <Sidebar />
      <main className="ml-64 flex-1 overflow-auto">
        <div className="p-8">
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">User Activity Dashboard</h1>
              <p className="text-slate-400">View your login attempts and recent actions</p>
            </div>
            
            <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
              <label htmlFor="orderFilter" className="text-slate-300 mr-3 text-sm font-semibold">
                Sort by Time:
              </label>
              <select
                id="orderFilter"
                value={order}
                onChange={handleOrderChange}
                className="bg-slate-700 text-white rounded px-3 py-1 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="desc">Latest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-900 border border-red-700 rounded-lg text-red-200">
              {error}
            </div>
          )}

          {loading ? (
             <div className="text-white">Loading activity...</div>
          ) : (
            <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
              <h2 className="text-xl font-semibold text-white mb-4">Login Attempts ({activities.length})</h2>
              
              {activities.length === 0 ? (
                <p className="text-slate-400">No activity logs found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-600">
                        <th className="py-3 px-4 text-slate-300">Time</th>
                        <th className="py-3 px-4 text-slate-300">IP Address</th>
                        <th className="py-3 px-4 text-slate-300">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activities.map((act) => (
                        <tr key={act.id} className="border-b border-slate-700 hover:bg-slate-750 transition">
                          <td className="py-3 px-4 text-slate-200">
                            {new Date(act.attempt_time).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-slate-400">
                            {act.ip_address || "Unknown"}
                          </td>
                          <td className="py-3 px-4">
                            {act.succeeded ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-900 text-green-200">
                                Success
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-900 text-red-200">
                                Failed
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
