import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import {
  listLinks,
  getLinkStats,
  getLinkDailyStats,
  type DashboardLink,
} from "../api";

export default function Dashboard() {
  const [links, setLinks] = useState<DashboardLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    listLinks()
      .then((list) =>
        Promise.all(
          list.map(async (link) => {
            const [stats, dailyClicks] = await Promise.all([
              getLinkStats(link.id),
              getLinkDailyStats(link.id),
            ]);
            return {
              ...link,
              totalClicks: stats.totalClicks,
              dailyClicks,
            };
          })
        )
      )
      .then((data) => {
        if (!cancelled) {
          setLinks(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load links"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <div className="loading">Loading links</div>;
  }

  if (error) {
    return (
      <div className="page">
        <div className="error-msg" role="alert">
          Error: {error}
        </div>
      </div>
    );
  }

  if (links.length === 0) {
    return (
      <div className="page">
        <div className="empty-state">
          <p>No links yet. Create your first short link!</p>
          <Link to="/create" className="btn-primary">
            + Create Link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <Link to="/create" className="btn-primary">
          + Create Link
        </Link>
      </div>
      <ul className="link-list">
        {links.map((link) => (
          <li key={link.id} className="link-card">
            <div className="link-card-header">
              <span className="link-slug">/{link.slug}</span>
              <span className="link-stats">
                <strong>{link.totalClicks}</strong>{" "}
                {link.totalClicks === 1 ? "click" : "clicks"}
              </span>
            </div>
            <div className="link-target">→ {link.targetUrl}</div>
            {link.dailyClicks.length > 0 ? (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={100}>
                  <BarChart
                    data={link.dailyClicks}
                    margin={{ top: 4, right: 4, left: -20, bottom: 4 }}
                  >
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={{ stroke: "#334155" }}
                      tickLine={false}
                    />
                    <YAxis
                      width={40}
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#1e293b",
                        border: "1px solid #334155",
                        borderRadius: "6px",
                        fontSize: "0.8rem",
                      }}
                    />
                    <Bar
                      dataKey="clicks"
                      fill="#6366f1"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="no-data">No click data yet</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
