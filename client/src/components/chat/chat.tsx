import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/auth/hooks";
import { ChatHeader } from "./chat-header";
import { ChatInput } from "./chat-input";
import { InterviewEndedPanel } from "./interview-ended-panel";
import { MessageList } from "./message-list";
import { useInterviewChat } from "./use-interview-chat";

const Chat = ({ onEnded }: { onEnded?: () => void }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { messages, isWaiting, isEnded, isSpeaking, progress, send } = useInterviewChat();

  useEffect(() => {
    if (isEnded) onEnded?.();
  }, [isEnded, onEnded]);

  if (!user) return null;

  return (
    <>
      <ChatHeader isSpeaking={isSpeaking} progress={progress} isEnded={isEnded} />
      <MessageList messages={messages} isTyping={isWaiting} user={user} />
      {isEnded ? (
        <InterviewEndedPanel onShowFeedback={() => navigate("/feedback")} />
      ) : (
        <ChatInput disabled={isEnded} isWaiting={isWaiting} onSend={send} />
      )}
    </>
  );
};

export default Chat;
