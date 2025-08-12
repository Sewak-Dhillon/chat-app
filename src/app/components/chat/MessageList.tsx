"use client";

import { useState, useEffect, useRef } from "react";
import { Avatar, Modal, Image } from "antd";
import {
  UserOutlined,
  FileOutlined,
  PlayCircleOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { Database, supabase } from "@/app/lib/supabase";
import { useAuth } from "@/app/hooks/useAuth";

type Message = Database["public"]["Tables"]["messages"]["Row"] & {
  profiles: {
    username: string;
    avatar_url: string | null;
  };
};

interface MessageListProps {
  chatId: string;
  refreshTrigger: number;
}

const formatMessageTime = (date: string) => {
  const messageDate = new Date(date);
  return messageDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDateSeparator = (date: string) => {
  const messageDate = new Date(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (messageDate.toDateString() === today.toDateString()) {
    return "Today";
  } else if (messageDate.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  } else {
    return messageDate.toLocaleDateString([], {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }
};

const getOptimizedImageUrl = (url: string, width = 300) => {
  if (url.includes("cloudinary.com")) {
    const parts = url.split("/");
    const uploadIndex = parts.findIndex((part) => part === "upload");
    if (uploadIndex !== -1) {
      const publicIdParts = parts.slice(uploadIndex + 1);
      const publicId = publicIdParts.join("/");
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      return `https://res.cloudinary.com/${cloudName}/image/upload/w_${width},f_auto,q_auto/${publicId}`;
    }
  }
  return url;
};

export default function MessageList({
  chatId,
  refreshTrigger,
}: MessageListProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{
    url: string;
    type: string;
  } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (chatId) {
      fetchMessages();
      subscribeToMessages();
    }
  }, [chatId, refreshTrigger]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select(
        `
        *,
        profiles(username, avatar_url)
      `
      )
      .eq("chat_id", chatId)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setMessages(data);
    }
  };

  const subscribeToMessages = () => {
    const subscription = supabase
      .channel(`messages:${chatId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          fetchMessages();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleMediaClick = (url: string, type: string) => {
    setPreviewMedia({ url, type });
    setPreviewVisible(true);
  };

  const shouldShowDateSeparator = (
    currentMessage: Message,
    previousMessage: Message | null
  ) => {
    if (!previousMessage) return true;

    const currentDate = new Date(currentMessage.created_at).toDateString();
    const previousDate = new Date(previousMessage.created_at).toDateString();

    return currentDate !== previousDate;
  };

  const renderMessageContent = (message: Message) => {
    const isOwn = message.sender_id === user?.id;

    if (message.message_type === "text") {
      return (
        <div
          className={`max-w-md px-3 py-2 rounded-lg relative ${
            isOwn
              ? "bg-green-500 text-white ml-auto rounded-br-sm"
              : "bg-white text-gray-800 shadow-sm rounded-bl-sm"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
          <div
            className={`text-xs mt-1 flex items-center justify-end space-x-1 ${
              isOwn ? "text-green-100" : "text-gray-500"
            }`}
          >
            <span>{formatMessageTime(message.created_at)}</span>
            {isOwn && (
              <svg width="16" height="15" className="fill-current">
                <path d="m15.01 3.316-.478-.372a.365.365 0 0 0-.51.063L8.666 9.879a.32.32 0 0 1-.484.033l-.358-.325a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512zm-4.1 0-.478-.372a.365.365 0 0 0-.51.063L4.566 9.879a.32.32 0 0 1-.484.033L3.724 9.587a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512z"></path>
              </svg>
            )}
          </div>
        </div>
      );
    }

    if (message.message_type === "image") {
      return (
        <div className={`max-w-sm ${isOwn ? "ml-auto" : ""}`}>
          <div
            className={`p-1 rounded-lg ${
              isOwn
                ? "bg-green-500 rounded-br-sm"
                : "bg-white shadow-sm rounded-bl-sm"
            }`}
          >
            <Image
              src={getOptimizedImageUrl(
                message.media_url! || "/placeholder.svg"
              )}
              alt={message.file_name || "Image"}
              className="rounded-md cursor-pointer max-h-64 object-cover w-full"
              preview={false}
              onClick={() => handleMediaClick(message.media_url!, "image")}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = message.media_url! || "/placeholder.svg";
              }}
            />
            {message.content && (
              <p
                className={`mt-2 px-2 ${
                  isOwn ? "text-white" : "text-gray-800"
                }`}
              >
                {message.content}
              </p>
            )}
            <div
              className={`text-xs mt-1 px-2 pb-1 flex items-center justify-end space-x-1 ${
                isOwn ? "text-green-100" : "text-gray-500"
              }`}
            >
              <span>{formatMessageTime(message.created_at)}</span>
              {isOwn && (
                <svg width="16" height="15" className="fill-current">
                  <path d="m15.01 3.316-.478-.372a.365.365 0 0 0-.51.063L8.666 9.879a.32.32 0 0 1-.484.033l-.358-.325a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512zm-4.1 0-.478-.372a.365.365 0 0 0-.51.063L4.566 9.879a.32.32 0 0 1-.484.033L3.724 9.587a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512z"></path>
                </svg>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (message.message_type === "video") {
      return (
        <div className={`max-w-sm ${isOwn ? "ml-auto" : ""}`}>
          <div
            className={`p-1 rounded-lg ${
              isOwn
                ? "bg-green-500 rounded-br-sm"
                : "bg-white shadow-sm rounded-bl-sm"
            }`}
          >
            <div
              className="relative cursor-pointer rounded-md overflow-hidden"
              onClick={() => handleMediaClick(message.media_url!, "video")}
            >
              <video
                src={message.media_url!}
                className="max-h-64 object-cover w-full"
                poster={message.media_url!}
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                <PlayCircleOutlined className="text-4xl text-white" />
              </div>
            </div>
            {message.content && (
              <p
                className={`mt-2 px-2 ${
                  isOwn ? "text-white" : "text-gray-800"
                }`}
              >
                {message.content}
              </p>
            )}
            <div
              className={`text-xs mt-1 px-2 pb-1 flex items-center justify-end space-x-1 ${
                isOwn ? "text-green-100" : "text-gray-500"
              }`}
            >
              <span>{formatMessageTime(message.created_at)}</span>
              {isOwn && (
                <svg width="16" height="15" className="fill-current">
                  <path d="m15.01 3.316-.478-.372a.365.365 0 0 0-.51.063L8.666 9.879a.32.32 0 0 1-.484.033l-.358-.325a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512zm-4.1 0-.478-.372a.365.365 0 0 0-.51.063L4.566 9.879a.32.32 0 0 1-.484.033L3.724 9.587a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512z"></path>
                </svg>
              )}
            </div>
          </div>
        </div>
      );
    }

    // File message
    return (
      <div className={`max-w-sm ${isOwn ? "ml-auto" : ""}`}>
        <div
          className={`p-3 rounded-lg ${
            isOwn
              ? "bg-green-500 text-white rounded-br-sm"
              : "bg-white text-gray-800 shadow-sm rounded-bl-sm"
          }`}
        >
          <div className="flex items-center space-x-3">
            <div
              className={`p-2 rounded-full ${
                isOwn ? "bg-green-600" : "bg-gray-100"
              }`}
            >
              <FileOutlined
                className={`text-lg ${isOwn ? "text-white" : "text-gray-600"}`}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{message.file_name}</p>
              <p
                className={`text-xs ${
                  isOwn ? "text-green-100" : "text-gray-500"
                }`}
              >
                {message.file_size &&
                  `${(message.file_size / 1024 / 1024).toFixed(2)} MB`}
              </p>
            </div>
            <DownloadOutlined
              className={`text-lg cursor-pointer ${
                isOwn ? "text-green-100" : "text-gray-500"
              }`}
            />
          </div>
          {message.content && <p className="mt-2">{message.content}</p>}
          <div
            className={`text-xs mt-2 flex items-center justify-end space-x-1 ${
              isOwn ? "text-green-100" : "text-gray-500"
            }`}
          >
            <span>{formatMessageTime(message.created_at)}</span>
            {isOwn && (
              <svg width="16" height="15" className="fill-current">
                <path d="m15.01 3.316-.478-.372a.365.365 0 0 0-.51.063L8.666 9.879a.32.32 0 0 1-.484.033l-.358-.325a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512zm-4.1 0-.478-.372a.365.365 0 0 0-.51.063L4.566 9.879a.32.32 0 0 1-.484.033L3.724 9.587a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.512z"></path>
              </svg>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {messages.map((message, index) => {
          const isOwn = message.sender_id === user?.id;
          const previousMessage = index > 0 ? messages[index - 1] : null;
          const showDateSeparator = shouldShowDateSeparator(
            message,
            previousMessage
          );

          return (
            <div key={message.id}>
              {showDateSeparator && (
                <div className="flex justify-center my-4">
                  <div className="bg-white px-3 py-1 rounded-full shadow-sm text-xs text-gray-600">
                    {formatDateSeparator(message.created_at)}
                  </div>
                </div>
              )}

              <div
                className={`flex items-end space-x-2 mb-1 ${
                  isOwn ? "flex-row-reverse space-x-reverse" : ""
                }`}
              >
                {!isOwn && message?.profiles.avatar_url ? (
                  <Avatar
                    src={message.profiles.avatar_url}
                    icon={<UserOutlined />}
                    size={32}
                    className="mb-1"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-green-400 flex justify-center items-center text-white">
                    {message.profiles.username.charAt(0).toUpperCase()}{" "}
                  </div>
                )}

                <div
                  className={`flex flex-col ${
                    isOwn ? "items-end" : "items-start"
                  } max-w-[70%]`}
                >
                  {renderMessageContent(message)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <Modal
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
        width="90%"
        centered
        className="media-preview-modal"
      >
        {previewMedia && (
          <div className="text-center">
            {previewMedia.type === "image" ? (
              <img
                src={previewMedia.url || "/placeholder.svg"}
                alt="Preview"
                className="max-w-full max-h-[80vh] object-contain"
              />
            ) : (
              <video
                src={previewMedia.url}
                controls
                className="max-w-full max-h-[80vh]"
              />
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
