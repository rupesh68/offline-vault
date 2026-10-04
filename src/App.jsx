import { useState, useEffect } from "react";
import { Preferences } from "@capacitor/preferences";

export default function App() {
  const [service, setService] = useState("");
  const [password, setPassword] = useState("");
  const [vault, setVault] = useState([]);
  const [showPasswords, setShowPasswords] = useState({});

  // Clean async effect with cancellation guard
  useEffect(() => {
    let isMounted = true;

    async function loadVault() {
      const { value } = await Preferences.get({ key: "user_vault" });
      if (isMounted && value) {
        setVault(JSON.parse(value));
      }
    }

    loadVault();

    return () => {
      isMounted = false;
    };
  }, []);

  const saveVaultToDevice = async (updatedVault) => {
    setVault(updatedVault);
    await Preferences.set({
      key: "user_vault",
      value: JSON.stringify(updatedVault),
    });
  };

  const handleAddPassword = async (e) => {
    e.preventDefault();
    if (!service.trim() || !password.trim()) return;

    const newItem = {
      id: Date.now(),
      service: service.trim(),
      password: password.trim(),
      createdAt: new Date().toLocaleDateString(),
    };

    const updated = [newItem, ...vault];
    await saveVaultToDevice(updated);
    setService("");
    setPassword("");
  };

  const handleDelete = async (id) => {
    const updated = vault.filter((item) => item.id !== id);
    await saveVaultToDevice(updated);
  };

  const toggleVisibility = (id) => {
    setShowPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownloadCSV = () => {
    if (vault.length === 0) {
      alert("No passwords to export!");
      return;
    }

    let csvContent = "Service,Password,Date Added\n";
    vault.forEach((item) => {
      const escapedService = `"${item.service.replace(/"/g, '""')}"`;
      const escapedPassword = `"${item.password.replace(/"/g, '""')}"`;
      csvContent += `${escapedService},${escapedPassword},${item.createdAt}\n`;
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `passwords_backup_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center p-4 font-sans">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center pt-4">
          <div>
            <h1 className="text-2xl font-bold text-emerald-400">
              Offline Vault
            </h1>
            <p className="text-xs text-slate-400">Tailwind v4 + Capacitor</p>
          </div>
          <button
            onClick={handleDownloadCSV}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1 shadow-md transition cursor-pointer"
          >
            📥 Export CSV
          </button>
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleAddPassword}
          className="bg-slate-800 p-4 rounded-xl border border-slate-700 space-y-4 shadow-lg"
        >
          <h2 className="text-sm font-semibold text-slate-300">
            Add New Password
          </h2>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Service Name
            </label>
            <input
              type="text"
              placeholder="e.g. Instagram, Netflix"
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-emerald-500 text-white placeholder-slate-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-emerald-500 text-white placeholder-slate-500"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
          >
            Save Password
          </button>
        </form>

        {/* Stored Passwords List */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-400">
            Stored Accounts ({vault.length})
          </h2>

          {vault.length === 0 ? (
            <div className="text-center py-8 bg-slate-800/50 rounded-xl border border-dashed border-slate-700">
              <p className="text-sm text-slate-500">No passwords saved yet.</p>
            </div>
          ) : (
            vault.map((item) => (
              <div
                key={item.id}
                className="bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex justify-between items-center shadow-sm"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-slate-200 text-sm">
                    {item.service}
                  </p>
                  <p className="text-xs font-mono text-emerald-400">
                    {showPasswords[item.id] ? item.password : "••••••••••••"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleVisibility(item.id)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 text-xs bg-slate-700/50 rounded-md cursor-pointer"
                  >
                    {showPasswords[item.id] ? "Hide" : "Show"}
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-rose-400 hover:text-rose-300 text-xs bg-slate-700/50 rounded-md cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
