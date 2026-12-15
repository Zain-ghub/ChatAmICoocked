import { useEffect, useRef, useState, type FormEvent } from "react";
import { socket } from "../socket.ts";
import type { Message } from "../types";

type Props = {
  username: string;
  roomName: string;
  initialMessages: Message[];
  initialMembers: string[];
  onLeave: () => void;
};

function typingText(users: string[]) {
  if (users.length === 0) return "";
  if (users.length === 1) return `${users[0]} is typing...`;
  if (users.length === 2) return `${users[0]} and ${users[1]} are typing...`;
  return "Several people are typing...";  // Might as well
}

export default function ChatView({
  username,
  roomName,
  initialMessages,
  initialMembers,
  onLeave,
}: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [members, setMembers] = useState<string[]>(initialMembers);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [text, setText] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<number | undefined>(undefined);
  const isTyping = useRef(false);

  // Subscribe to everything the server pushes for this room
  useEffect(() => {
    function onNewMessage(message: Message) {
      if (message.room === roomName) {
        setMessages((prev) => [...prev, message]);
      }
    }

    function onRoomMembers(data: { room: string; members: string[] }) {
      if (data.room === roomName) {
        setMembers(data.members);
      }
    }

    function onUserTyping(data: {
      room: string;
      username: string;
      isTyping: boolean;
    }) {
      if (data.room !== roomName) return;
      setTypingUsers((prev) => {
        if (data.isTyping) {
          return prev.includes(data.username) ? prev : [...prev, data.username];
        }
        return prev.filter((u) => u !== data.username);
      });
    }

    socket.on("new_message", onNewMessage);
    socket.on("room_members", onRoomMembers);
    socket.on("user_typing", onUserTyping);

    return () => {
      socket.off("new_message", onNewMessage);
      socket.off("room_members", onRoomMembers);
      socket.off("user_typing", onUserTyping);
    };
  }, [roomName]);

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Stop any pending typing timer when leaving the screen
  useEffect(() => {
    return () => window.clearTimeout(typingTimeout.current);
  }, []);

  function stopTyping() {
    window.clearTimeout(typingTimeout.current);
    if (isTyping.current) {
      isTyping.current = false;
      socket.emit("typing", { room: roomName, isTyping: false });
    }
  }

  function handleChange(value: string) {
    setText(value);

    if (!isTyping.current) {
      isTyping.current = true;
      socket.emit("typing", { room: roomName, isTyping: true });
    }

    // If there is no keystroke for 4 seconds, we count it as stopped typing
    window.clearTimeout(typingTimeout.current);
    typingTimeout.current = window.setTimeout(stopTyping, 4000);
  }

  function handleSend(e: FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    socket.emit("send_message", { room: roomName, text: trimmed });
    setText("");
    stopTyping();
  }

  return (
    <div className="flex h-dvh flex-col bg-slate-900 text-white">
      <header className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">{roomName}</h1>
          <p className="text-xs text-slate-400">{members.length} in this room</p>
        </div>
        <button
          onClick={onLeave}
          className="ml-3 shrink-0 rounded-lg bg-slate-700 px-3 py-1.5 text-sm hover:bg-slate-600"
        >
          Leave
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <p className="text-center text-slate-400">
                No messages yet. Say hi!
              </p>
            )}

            {messages.map((m) => {
              const mine = m.username === username;
              return (
                <div
                  key={m.id}
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-3 py-2 md:max-w-[60%] ${
                      mine ? "bg-indigo-600" : "bg-slate-700"
                    }`}
                  >
                    <div className="mb-0.5 flex items-baseline gap-2 text-xs text-slate-300">
                      <span className="font-medium">{mine ? "You" : m.username}</span>
                      <span>
                        {new Date(m.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="break-words">{m.text}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <div className="h-6 px-4 text-sm italic text-slate-400">
            {typingText(typingUsers)}
          </div>

          <form
            onSubmit={handleSend}
            className="flex gap-2 border-t border-slate-700 p-3"
          >
            <input
              value={text}
              onChange={(e) => handleChange(e.target.value)}
              placeholder="Type a message"
              className="min-w-0 flex-1 rounded-lg bg-slate-700 px-3 py-2 placeholder-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium hover:bg-indigo-500 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </main>

        <aside className="hidden w-56 shrink-0 overflow-y-auto border-l border-slate-700 p-4 md:block">
          <h2 className="mb-3 text-sm font-medium text-slate-300">
            In this room ({members.length})
          </h2>
          <ul className="space-y-2">
            {members.map((member) => (
              <li key={member} className="flex items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-green-500" />
                <span className="truncate">
                  {member}
                  {member === username && (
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