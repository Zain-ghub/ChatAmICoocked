import express from "express";
import http from "http";
import cors from "cors";
import { registerSocketHandlers, Room } from "./socket";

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

registerSocketHandlers(io, {
  users,
  rooms,
  broadcastOnlineUsers,
  getRoomList,
  broadcastRoomList,
  broadcastRoomMembers,
  leaveRoom,
});

const PORT = 3001;
httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});