import { useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { ArrowLeft, MessageSquare, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { chatsApi } from '../api/endpoints'
import { EmptyState, ErrorState } from '../components/Skeletons'
import { useAuth } from '../hooks/useAuth'
import { useSocket } from '../hooks/useSocket'

export default function ChatPage() {
  const { user } = useAuth()
  const { socket, connected } = useSocket()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeChatId = searchParams.get('chatId') || ''

  const [liveMessages, setLiveMessages] = useState([])
  const [text, setText] = useState('')
  const [typingInfo, setTypingInfo] = useState({ chatId: '', name: '' })
  const messagesEndRef = useRef(null)
  const typingTimerRef = useRef(null)

  const {
    data: chats = [],
    isLoading: chatsLoading,
    isError: chatsError,
    refetch: refetchChats,
  } = useQuery({
    queryKey: ['chats'],
    queryFn: chatsApi.list,
  })

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ['chat-messages', activeChatId],
    queryFn: () => chatsApi.getMessages(activeChatId, { page: 1, limit: 100 }),
    enabled: Boolean(activeChatId),
  })

  const messages = useMemo(() => {
    const history = historyData?.items || []
    const extras = liveMessages.filter((m) => m.chatId === activeChatId)
    const seen = new Set(history.map((m) => m.id))
    return [...history, ...extras.filter((m) => !seen.has(m.id))]
  }, [historyData?.items, liveMessages, activeChatId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, activeChatId])

  useEffect(() => {
    if (!socket || !connected) return undefined

    if (activeChatId) {
      socket.emit('join_room', activeChatId)
    }

    const onMessage = (msg) => {
      setLiveMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
      queryClient.invalidateQueries({ queryKey: ['chats'] })
    }

    const onChatUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] })
    }

    const onTypingStart = ({ chatId, userId, name }) => {
      if (chatId === activeChatId && userId !== user?.id) {
        setTypingInfo({ chatId, name: name || 'Someone' })
      }
    }

    const onTypingStop = ({ chatId, userId }) => {
      if (chatId === activeChatId && userId !== user?.id) {
        setTypingInfo({ chatId: '', name: '' })
      }
    }

    socket.on('receive_message', onMessage)
    socket.on('chat_updated', onChatUpdated)
    socket.on('typing_start', onTypingStart)
    socket.on('typing_stop', onTypingStop)

    return () => {
      socket.off('receive_message', onMessage)
      socket.off('chat_updated', onChatUpdated)
      socket.off('typing_start', onTypingStart)
      socket.off('typing_stop', onTypingStop)
    }
  }, [socket, connected, activeChatId, user?.id, queryClient])

  const getOtherParticipant = (chat) => {
    const other = chat?.participants?.find((p) => p.userId !== user?.id)
    return other?.user
  }

  const activeChat = chats.find((c) => c.id === activeChatId)
  const activeOther = activeChat ? getOtherParticipant(activeChat) : null
  const typingUser = typingInfo.chatId === activeChatId ? typingInfo.name : ''

  const handleInputChange = (val) => {
    setText(val)
    if (!socket || !activeChatId) return

    socket.emit('typing_start', { chatId: activeChatId })
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing_stop', { chatId: activeChatId })
    }, 1500)
  }

  const handleSend = (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || !socket || !activeChatId) return

    socket.emit('send_message', { chatId: activeChatId, content: trimmed })
    socket.emit('typing_stop', { chatId: activeChatId })
    setText('')
  }

  return (
    <div className='mx-auto max-w-6xl'>
      <div className='grid h-[calc(100vh-11rem)] min-h-[480px] grid-cols-1 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm md:grid-cols-12'>
        {/* Conversation List */}
        <div
          className={`flex flex-col border-r border-[var(--border)] md:col-span-4 ${
            activeChatId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className='flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5'>
            <h1 className='text-base font-bold'>Messages</h1>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connected ? 'bg-[var(--success)]' : 'bg-amber-500'
              }`}
              title={connected ? 'Live connected' : 'Reconnecting...'}
            />
          </div>

          <div className='flex-1 overflow-y-auto'>
            {chatsLoading ? (
              <div className='space-y-2 p-3'>
                {[1, 2, 3].map((n) => (
                  <div key={n} className='h-14 animate-pulse rounded-lg bg-[var(--muted)]' />
                ))}
              </div>
            ) : chatsError ? (
              <div className='p-4'>
                <ErrorState message='Could not load chats.' onRetry={refetchChats} />
              </div>
            ) : chats.length === 0 ? (
              <div className='p-6 text-center text-xs text-[var(--muted-foreground)]'>
                No conversations yet. Click &ldquo;Contact Seller&rdquo; on any listing or service
                to start chatting.
              </div>
            ) : (
              chats.map((chat) => {
                const other = getOtherParticipant(chat)
                const otherName = other?.profile?.name || 'Student'
                const lastMsg = chat.messages?.[0]
                const selected = chat.id === activeChatId

                return (
                  <button
                    key={chat.id}
                    type='button'
                    onClick={() => {
                      setTypingInfo({ chatId: '', name: '' })
                      setSearchParams({ chatId: chat.id })
                    }}
                    className={`flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-left transition-colors ${
                      selected ? 'bg-[var(--primary)]/10' : 'hover:bg-[var(--muted)]'
                    }`}
                  >
                    {other?.profile?.avatarUrl ? (
                      <img
                        src={other.profile.avatarUrl}
                        alt={otherName}
                        className='h-10 w-10 shrink-0 rounded-full object-cover'
                      />
                    ) : (
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)]/15 text-sm font-bold text-[var(--primary)]'>
                        {otherName[0].toUpperCase()}
                      </div>
                    )}
                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center justify-between gap-2'>
                        <span className='truncate text-sm font-semibold'>{otherName}</span>
                        {lastMsg && (
                          <span className='shrink-0 text-[10px] text-[var(--muted-foreground)]'>
                            {formatDistanceToNow(new Date(lastMsg.createdAt), { addSuffix: false })}
                          </span>
                        )}
                      </div>
                      <p className='truncate text-xs text-[var(--muted-foreground)]'>
                        {lastMsg ? lastMsg.content : 'Start a conversation...'}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Active Chat Room */}
        <div
          className={`flex flex-col md:col-span-8 ${
            activeChatId ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activeChatId ? (
            <div className='flex flex-1 items-center justify-center p-6'>
              <EmptyState
                icon={MessageSquare}
                title='Select a conversation'
                description='Choose a chat on the left or message someone from a listing or service page.'
              />
            </div>
          ) : (
            <>
              <div className='flex items-center gap-3 border-b border-[var(--border)] px-4 py-3'>
                <button
                  type='button'
                  onClick={() => setSearchParams({})}
                  className='rounded-md p-1.5 hover:bg-[var(--muted)] md:hidden'
                  aria-label='Back to inbox'
                >
                  <ArrowLeft className='h-4 w-4' />
                </button>
                <div>
                  <p className='text-sm font-bold'>
                    {activeOther?.profile?.name || 'Conversation'}
                  </p>
                  {typingUser ? (
                    <p className='text-xs font-medium text-[var(--primary)]'>
                      {typingUser} is typing...
                    </p>
                  ) : (
                    <p className='text-xs text-[var(--muted-foreground)]'>
                      {activeOther?.profile?.department || 'Campus Member'}
                    </p>
                  )}
                </div>
              </div>

              <div className='flex-1 space-y-3 overflow-y-auto bg-[var(--background)] p-4'>
                {historyLoading ? (
                  <div className='space-y-3'>
                    {[1, 2, 3].map((n) => (
                      <div key={n} className='h-10 w-2/3 animate-pulse rounded-xl bg-[var(--muted)]' />
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <p className='py-10 text-center text-xs text-[var(--muted-foreground)]'>
                    Say hello to start the conversation!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === user?.id
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2 text-sm shadow-xs ${
                            isMine
                              ? 'rounded-br-sm bg-[var(--primary)] text-white'
                              : 'rounded-bl-sm border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]'
                          }`}
                        >
                          <p className='whitespace-pre-wrap break-words'>{msg.content}</p>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSend}
                className='flex items-center gap-2 border-t border-[var(--border)] bg-[var(--card)] p-3'
              >
                <input
                  type='text'
                  value={text}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder='Write a message...'
                  className='h-10 flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 text-sm focus:border-[var(--primary)] focus:outline-none'
                />
                <button
                  type='submit'
                  disabled={!text.trim() || !connected}
                  aria-label='Send message'
                  className='flex h-10 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50'
                >
                  <Send className='h-4 w-4' />
                  <span className='hidden sm:inline'>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
