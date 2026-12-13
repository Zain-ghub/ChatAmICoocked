import express from "express";
import http from "http";
import cors from "cors";
import { randomUUID } from "crypto";
import { Server, Socket } from "socket.io";

const app = express();
app.use(cors());

app.get("/health", (_req, res) => {
  res.send("ok");
});

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: { origin: "http://localhost:5173" },
});

type Message = {
  id: string;
  room: string;
  username: string;
  text: string;
  timestamp: number;
};

type Room = {
  name: string;
  members: Set<string>; // usernames
  messages: Message[];
};

type Ack = (result: {
  ok: boolean;
  error?: string;
  messages?: Message[];
  members?: string[];
}) => void;

// socket id -> username
const users = new Map<string, string>();
// room name -> room data
const rooms = new Map<string, Room>();

function broadcastOnlineUsers() {
  io.emit("online_users", Array.from(users.values()));
}

function getRoomList() {
  return Array.from(rooms.values()).map((room) => ({
    name: room.name,
    memberCount: room.members.size,
  }));
}

function broadcastRoomList() {
  io.emit("room_list", getRoomList());
}

function broadcastRoomMembers(roomName: string) {
  const room = rooms.get(roomName);
  if (!room) return;
  io.to(roomName).emit("room_members", {
    room: roomName,
    members: Array.from(room.members),
  });
}

function leaveRoom(socket: Socket, roomName: string) {
  const username = users.get(socket.id);
  const room = rooms.get(roomName);
  if (!username || !room) return;

  socket.leave(roomName);
  room.members.delete(username);
  io.to(roomName).emit("user_typing", {
    room: roomName,
    username,
    isTyping: false,
  });
  broadcastRoomMembers(roomName);
  broadcastRoomList();
}

io.on("connection", (socket) => {
  console.log("connected:", socket.id);

  socket.on("login", (username: string, callback: Ack) => {
    const name = (username ?? "").trim();

    if (!name) {
      return callback({ ok: false, error: "Username is required" });
    }

    const taken = Array.from(users.values()).some(
      (existing) => existing.toLowerCase() === name.toLowerCase()
    );
    if (taken) {
      return callback({ ok: false, error: "Username is already taken" });
    }

    users.set(socket.id, name);
    console.log("logged in:", name);
    callback({ ok: true });
    broadcastOnlineUsers();
    socket.emit("room_list", getRoomList());
  });

  socket.on("create_room", (roomName: string, callback: Ack) => {
    if (!users.has(socket.id)) {
      return callback({ ok: false, error: "Not logged in" });
    }

    const name = (roomName ?? "").trim();
    if (!name) {
      return callback({ ok: false, error: "Room name is required" });
    }
    if (rooms.has(name)) {
      return callback({ ok: false, error: "Room already exists" });
    }

    rooms.set(name, { name, members: new Set(), messages: [] });
    console.log("room created:", name);
    callback({ ok: true });
    broadcastRoomList();
  });

  socket.on("join_room", (roomName: string, callback: Ack) => {
    const username = users.get(socket.id);
    if (!username) {
      return callback({ ok: false, error: "Not logged in" });
    }

    const room = rooms.get(roomName);
    if (!room) {
      return callback({ ok: false, error: "Room does not exist" });
    }

    socket.join(roomName);
    room.members.add(username);
    console.log(username, "joined", roomName);

    callback({
      ok: true,
      messages: room.messages,
      members: Array.from(room.members),
    });
    broadcastRoomMembers(roomName);
    broadcastRoomList();
  });

  socket.on("leave_room", (roomName: string) => {
    leaveRoom(socket, roomName);
  });

  socket.on("send_message", (data: { room: string; text: string }) => {
    const username = users.get(socket.id);
    const room = rooms.get(data?.room);
    if (!username || !room || !room.members.has(username)) return;

    const text = (data.text ?? "").trim();
    if (!text) return;

    const message: Message = {
      id: randomUUID(),
      room: room.name,
      username,
      text,
      timestamp: Date.now(),
    };
    room.messages.push(message);
    io.to(room.name).emit("new_message", message);
  });

  socket.on("typing", (data: { room: string; isTyping: boolean }) => {
    const username = users.get(socket.id);
    const room = rooms.get(data?.room);
    if (!username || !room || !room.members.has(username)) return;

    // socket.to(...) sends to everyone in the room except the sender
    socket.to(room.name).emit("user_typing", {
      room: room.name,
      username,
      isTyping: Boolean(data.isTyping),
    });
  });

  socket.on("disconnect", () => {
    const username = users.get(socket.id);
    console.log("disconnected:", socket.id, username);

    if (username) {
      for (const room of rooms.values()) {
        if (room.members.delete(username)) {
          io.to(room.name).emit("user_typing", {
            room: room.name,
            username,
            isTyping: false,
          });
          broadcastRoomMembers(room.name);
        }
      }
    }

    users.delete(socket.id);
    broadcastOnlineUsers();
    broadcastRoomList();
  });
});

const PORT = 3001;
httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});