# Real-time Chat

A real-time chat app with rooms, an online users list and a typing indicator.
The server and the client talk over WebSockets using socket.io.

## Features

- Pick a username to join (usernames must be unique among online users)
- Create chat rooms; any other user can join them
- Real-time messaging inside a room
- Online users list, updated live
- Per-room member list
- "User is typing..." indicator
- Responsive layout for desktop, tablet and mobile

## Tech stack

- **Backend:** TypeScript, Express, socket.io (run with `tsx`)
- **Frontend:** TypeScript, React (Vite), Tailwind CSS, socket.io-client

## Project structure

```
.
├── src/
│   ├── index.ts        # Express app, http server, socket.io setup,
│   │                   # shared in-memory state (users, rooms) and helpers
│   └── socket.ts       # registerSocketHandlers: all server-side socket.io events
├── package.json        # server dependencies and scripts
└── client/             # React app (Vite)
    └── src/
        ├── App.tsx             # top-level state and screen switching
        ├── socket.ts           # shared socket.io-client connection
        ├── types.ts            # shared data types
        └── components/
            ├── Login.tsx       # username screen
            ├── Lobby.tsx       # room list, create room, online users
            └── ChatView.tsx    # messages, members, typing indicator
```

Note: there are two files named `socket.ts`. `src/socket.ts` (server) registers
the event handlers, while `client/src/socket.ts` creates the single client
connection used by the whole React app.

## Getting started

You need Node.js 18 or newer. Both the server and the client must be running.

**1. Start the server** (from the repository root):

```bash
npm install
npm run dev
```

The server listens on http://localhost:3001 (health check at `/health`).

**2. Start the client** (in a second terminal):

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. To try it out, open the app in two browser tabs
and join with two different usernames.

> The server only accepts connections from `http://localhost:5173`
> (see the CORS setting in `src/index.ts`).

## How it works

`src/index.ts` owns the shared state: two `Map`s held in memory, `users`
(socket id → username) and `rooms` (room name → members and messages), plus
the broadcast helpers. These are passed to `registerSocketHandlers` in
`src/socket.ts` through a context object, and that function wires up every
socket event. The client sends events and the server broadcasts the resulting
updates.

| Event (client → server) | Purpose                                          |
| ----------------------- | ------------------------------------------------ |
| `login`                 | Register a username (acknowledged with ok/error) |
| `create_room`           | Create a new room                                |
| `join_room`             | Join a room, returns its history and members     |
| `leave_room`            | Leave a room                                     |
| `send_message`          | Post a message to a room                         |
| `typing`                | Start or stop the typing indicator               |

| Event (server → client) | Purpose                                          |
| ----------------------- | ------------------------------------------------ |
| `online_users`          | Current list of online usernames                 |
| `room_list`             | All rooms with member counts                     |
| `room_members`          | Members of a room (sent to that room)            |
| `new_message`           | A new message (sent to that room)                |
| `user_typing`           | Someone started or stopped typing                |

## Known limitations

- **In-memory storage:** as the task allows, there is no database. Rooms and
  messages are lost when the server restarts.
- **No authentication:** a username is just a name. Anyone can use any name
  that is not currently online, and every room is visible to every user.
- **No session persistence:** refreshing the page disconnects you, so you log
  in and rejoin your room again.
- Messages are not paginated, so a very long history would grow without limit.

## Possible improvements

- Persist the username and last room in `localStorage` to rejoin on refresh
- Real authentication, private rooms and a database for rooms and messages
- Message length limits and rate limiting
- Tests for the socket event handlers
