import { useState, type FormEvent } from "react";
import { socket } from "../socket.ts";

type Props = {
  onLogin: (username: string) => void;
};

export default function Login({ onLogin }: Props) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    socket.emit(
      "login",
      name,
      (result: { ok: boolean; error?: string }) => {
        setLoading(false);
        if (result.ok) {
          onLogin(name.trim());
        } else {
          setError(result.error ?? "Login failed");
        }
      }
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-xl bg-slate-800 p-6 shadow-lg"
      >
        <h1 className="mb-4 text-2xl font-semibold text-white">Join the chat</h1>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Choose a username"
          maxLength={20}
          className="w-full rounded-lg bg-slate-700 px-3 py-2 text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
        />

        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="mt-4 w-full rounded-lg bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? "Joining..." : "Join"}
        </button>
      </form>
    </div>
  );
}