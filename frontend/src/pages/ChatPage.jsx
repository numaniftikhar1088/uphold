import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import chatService from '../services/chatService';
import useChatSocket from '../hooks/useChatSocket';

const ChatPage = () => {
  const { user, token } = useAuth();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const { connected, sendMessage, addMessages, messages } = useChatSocket({ token, user, roomId: user?.id });

  useEffect(() => {
    if (!user?.id) return;

    const fetchMessages = async () => {
      setLoading(true);
      try {
        const { messages: existing } = await chatService.getMyConversation();
        addMessages(existing);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [user?.id, addMessages]);

  useEffect(() => {
    if (!connected) return;
  }, [connected]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-3xl bg-slate-900/80 p-8 shadow-xl shadow-slate-950/40">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-semibold">User chat</h1>
              <p className="mt-2 text-slate-400">Chat directly with an admin from your account.</p>
            </div>
            <div className="rounded-2xl bg-slate-950 px-4 py-3 text-sm text-slate-300">
              Status: {connected ? 'Connected' : 'Connecting...'}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr]">
          <div className="rounded-3xl bg-slate-900/80 p-6 shadow-lg shadow-slate-950/20">
            {loading ? (
              <p className="text-slate-400">Loading chat history...</p>
            ) : (
              <div className="flex h-[520px] flex-col gap-4 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
                <div className="flex-1 space-y-4 overflow-y-auto pr-2">
                  {messages.length === 0 ? (
                    <p className="text-slate-400">No messages yet. Start the conversation below.</p>
                  ) : (
                    messages.map((message) => {
                      const isMine = message.senderId === user?.id;
                      return (
                        <div
                          key={message._id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-3xl px-4 py-3 text-sm leading-6 ${
                              isMine ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-200'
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
                    })
                  )}
                </div>

                <form onSubmit={handleSend} className="mt-4 flex gap-3">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="w-full rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-cyan-400"
                    placeholder="Type your message..."
                  />
                  <button
                    type="submit"
                    className="rounded-3xl bg-cyan-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
