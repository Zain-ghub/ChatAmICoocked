import { useEffect, useState } from "react";
import Login from "./components/Login";
import Lobby from "./components/Lobby";
import ChatView from "./components/ChatView";
import { socket } from "./socket.ts";
import type { Message, RoomInfo } from "./types";

type CurrentRoom = {
  name: string;
  messages: Message[];
  members: string[];
};

export default function App() {
  const [username, setUsername] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [currentRoom, setCurrentRoom] = useState<CurrentRoom | null>(null);

  // Listen from the start, because the server sends the first
  // room list and online list right at login, before the lobby exists.
  useEffect(() => {
    function onRoomList(list: RoomInfo[]) {
      setRooms(list);
    }
    function onOnlineUsers(list: string[]) {
      setOnlineUsers(list);
    }

    socket.on("room_list", onRoomList);
    socket.on("online_users", onOnlineUsers);

    return () => {
      socket.off("room_list", onRoomList);
      socket.off("online_users", onOnlineUsers);
    };
  }, []);

  function handleLeaveRoom() {
    if (currentRoom) {
      socket.emit("leave_room", currentRoom.name);
    }
    setCurrentRoom(null);
  }

  if (!username) {
    return <Login onLogin={setUsername} />;
  }

  if (currentRoom) {
    return (
      <ChatView
        key={currentRoom.name}
        username={username}
        roomName={currentRoom.name}
        initialMessages={currentRoom.messages}
        initialMembers={currentRoom.members}
        onLeave={handleLeaveRoom}
      />
    );
  }

  return (
    <Lobby
      username={username}
      rooms={rooms}
      onlineUsers={onlineUsers}
      onJoinRoom={(name, messages, members) =>
        setCurrentRoom({ name, messages, members })
      }
    />
  );
}