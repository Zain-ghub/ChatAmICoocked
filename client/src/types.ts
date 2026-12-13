export type RoomInfo = {
  name: string;
  memberCount: number;
};

export type Message = {
  id: string;
  room: string;
  username: string;
  text: string;
  timestamp: number;
};