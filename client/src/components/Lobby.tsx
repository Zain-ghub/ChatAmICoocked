import { useState, type FormEvent } from "react";
import { socket } from "../socket.ts";
import type { Message, RoomInfo } from "../types";

type Props = {
  username: string;
  rooms: RoomInfo[];
  onlineUsers: string[];
  onJoinRoom: (
    roomName: string,
    messages: Message[],
    members: string[]
  ) => void;
};

export default function Lobby({
  username,
  rooms,
  onlineUsers,
  onJoinRoom,
}: Props) {
  const [newRoom, setNewRoom] = useState("");
  const [error, setError] = useState("");

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError("");

    socket.emit(
      "create_room",
      newRoom,
      (result: { ok: boolean; error?: string }) => {
        if (result.ok) {
          setNewRoom("");
        } else {
          setError(result.error ?? "Could not create room");
        }
      }
    );
  }

  function handleJoin(roomName: string) {
    setError("");

    socket.emit(
      "join_room",
      roomName,
      (result: {
        ok: boolean;
        error?: string;
        messages?: Message[];
        members?: string[];
      }) => {
        if (result.ok) {
          onJoinRoom(roomName, result.messages ?? [], result.members ?? []);
        } else {
          setError(result.error ?? "Could not join room");
        }
      }
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 text-white md:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Lobby</h1>
        <p className="text-sm text-slate-400">Logged in as {username}</p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="rounded-xl bg-slate-800 p-4 md:col-span-2">
          <h2 className="mb-3 text-lg font-medium">Rooms</h2>

          <form onSubmit={handleCreate} className="mb-4 flex gap-2">
            <input
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              placeholder="New room name"
              maxLength={30}
              className="min-w-0 flex-1 rounded-lg bg-slate-700 px-3 py-2 placeholder-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!newRoom.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium hover:bg-indigo-500 disabled:opacity-50"
            >
              Create
            </button>
          </form>

          {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

          {rooms.length === 0 ? (
            <p className="text-slate-400">No rooms yet. Create the first one!</p>
          ) : (
            <ul className="space-y-2">
              {rooms.map((room) => (
                <li key={room.name}>
                  <button
                    onClick={() => handleJoin(room.name)}
                    className="flex w-full items-center justify-between rounded-lg bg-slate-700 px-4 py-3 text-left hover:bg-slate-600"
                  >
                    <span className="truncate font-medium">{room.name}</span>
                    <span className="ml-3 shrink-0 text-sm text-slate-400">
                      {room.memberCount} inside
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="rounded-xl bg-slate-800 p-4">
          <h2 className="mb-3 text-lg font-medium">
            Online ({onlineUsers.length})
          </h2>
          <ul className="space-y-2">
            {onlineUsers.map((user) => (
              <li key={user} className="flex items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-green-500" />
                <span className="truncate">
                  {user}
                  {user === username && (
                    <span className="text-slate-400"> (you)</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}