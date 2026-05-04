import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import chatService from '../services/chatService';
import useChatSocket from '../hooks/useChatSocket';

const AdminChatPage = () => {
  const { user, token } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const roomId = selectedUser?.userId;
  const { connected, sendMessage, addMessages, messages } = useChatSocket({ token, user, roomId });

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const { conversations: list } = await chatService.getConversations();
        setConversations(list);
        if (!selectedUser && list.length > 0) {
          setSelectedUser(list[0]);
        }
      } catch (error) {
        console.error(error);
      }
    };

    fetchConversations();
  }, [selectedUser]);

  useEffect(() => {
    if (!roomId) return;

    const fetchMessages = async () => {
      setLoading(true);
      try {
        const { messages: existing } = await chatService.getConversationByUser(roomId);
        addMessages(existing);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [roomId, addMessages]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput('');
  };

  const activeMessages = useMemo(() => messages.filter((message) => message.userId === roomId), [messages, roomId]);

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto grid max-w-7xl gap-6 xl:grid-cols-[320px_1fr]">
        <aside className="rounded-3xl bg-slate-900/80 p-6 shadow-xl shadow-slate-950/40">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold">Admin chat</h1>
              <p className="mt-1 text-slate-400">Select a user conversation to respond in real time.</p>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300">
              {connected ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="space-y-3">
            {conversations.length === 0 ? (
              <div className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4 text-slate-400">
                No active conversations yet.
              </div>
            ) : (
              conversations.map((conversation) => {
                const isActive = selectedUser?.userId === conversation.userId;
                return (
                  <button
                    key={conversation.userId}
                    onClick={() => setSelectedUser(conversation)}
                    className={`w-full rounded-3xl border px-4 py-4 text-left transition ${
                      isActive
                        ? 'border-cyan-500 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-cyan-400'
                    }`}
                  >
                    <div className="font-semibold">{conversation.userName}</div>
                    <div className="mt-1 text-sm text-slate-500">{conversation.userEmail}</div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                      <span>{conversation.messageCount} messages</span>
                      <span>{new Date(conversation.lastMessage.createdAt).toLocaleString()}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <main className="rounded-3xl bg-slate-900/80 p-6 shadow-xl shadow-slate-950/40">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-white">Conversation</h2>
              <p className="mt-1 text-slate-400">Reply to the selected user in real time.</p>
            </div>
            <div className="text-sm text-slate-400">
              {selectedUser ? selectedUser.userName : 'Select a conversation'}
            </div>
          </div>

          <div className="flex h-[620px] flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/80">
            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <p className="text-slate-400">Loading messages...</p>
              ) : activeMessages.length === 0 ? (
                <p className="text-slate-400">No messages yet for this user.</p>
              ) : (
                <div className="space-y-4">
                  {activeMessages.map((message) => {
                    const isAdminMessage = message.isAdmin;
                    return (
                      <div
                        key={message._id}
                        className={`flex ${isAdminMessage ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-3xl px-4 py-3 text-sm leading-6 ${
                            isAdminMessage ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          <div className="font-semibold text-slate-100">{message.senderName}</div>
                          <div className="mt-2">{message.content}</div>
                          <div className="mt-2 text-right text-[11px] text-slate-500">
                            {new Date(message.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form onSubmit={handleSend} className="flex gap-3 border-t border-slate-800 bg-slate-900 p-4">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="w-full rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-cyan-400"
                placeholder="Write a reply..."
                disabled={!selectedUser}
              />
              <button
                type="submit"
                disabled={!selectedUser || !input.trim()}
                className="rounded-3xl bg-cyan-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                Send
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminChatPage;
