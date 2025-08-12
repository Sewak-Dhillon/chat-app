"use client";

import { Dispatch, SetStateAction, useState } from "react";
import { Layout, Avatar, Button, Dropdown } from "antd";
import {
  MoreOutlined,
  PhoneOutlined,
  VideoCameraOutlined,
  UserOutlined,
  TeamOutlined,
  BellFilled,
  BellOutlined,
} from "@ant-design/icons";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import { useEffect } from "react";
import { Database, supabase } from "@/app/lib/supabase";
import { useAuth } from "@/app/hooks/useAuth";
import { Modal, Form, Input } from "antd";

const { Content } = Layout;

type Chat = Database["public"]["Tables"]["chats"]["Row"] & {
  chat_members: Array<{
    profiles: {
      id: string;
      username: string;
      full_name: string | null;
      avatar_url: string | null;
      status: string;
    };
  }>;
};

interface ChatWindowProps {
  chatId: string | null;
}

export default function ChatWindow({ chatId }: ChatWindowProps) {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const { user } = useAuth();

  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const fetchMute = async () => {
      if (!chatId || !user?.id) return;
      const { data } = await supabase
        .from("chat_members")
        .select("is_muted")
        .eq("chat_id", chatId)
        .eq("user_id", user.id)
        .single();
      setIsMuted(data?.is_muted ?? false);
    };
    fetchMute();
  }, [chatId, user?.id]);

  const toggleMute = async () => {
    if (!chatId || !user?.id) return;
    const { error } = await supabase
      .from("chat_members")
      .update({ is_muted: !isMuted })
      .eq("chat_id", chatId)
      .eq("user_id", user.id);
    if (!error) setIsMuted(!isMuted);
  };
  useEffect(() => {
    if (chatId) {
      fetchChatDetails();
    }
  }, [chatId]);

  const fetchChatDetails = async () => {
    if (!chatId) return;

    const { data, error } = await supabase
      .from("chats")
      .select(
        `
        *,
        chat_members(
          profiles(id, username, full_name, avatar_url, status)
        )
      `
      )
      .eq("id", chatId)
      .single();

    if (!error && data) {
      setCurrentChat(data);
    }
  };

  const handleMessageSent = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const getChatName = () => {
    if (!currentChat) return "";

    if (currentChat.is_group) {
      return currentChat.name || "Group Chat";
    }

    const otherMember = currentChat.chat_members.find(
      (member) => member.profiles.id !== user?.id
    );
    return (
      otherMember?.profiles.username ||
      otherMember?.profiles.full_name ||
      "Unknown User"
    );
  };

  const getChatAvatar = () => {
    if (!currentChat) return null;

    if (currentChat.is_group) {
      return (
        <Avatar size={40} className="bg-green-500" icon={<TeamOutlined />} />
      );
    }

    const otherMember = currentChat.chat_members.find(
      (member) => member.profiles.id !== user?.id
    );
    return (
      <Avatar
        size={40}
        src={otherMember?.profiles.avatar_url || "/avatar.jpg"}
        className="bg-blue-500"
        icon={<UserOutlined />}
      />
    );
  };

  const getOnlineStatus = () => {
    if (!currentChat || currentChat.is_group) return null;

    const otherMember = currentChat.chat_members.find(
      (member) => member.profiles.id !== user?.id
    );

    return otherMember?.profiles.status === "online"
      ? "Online"
      : "Last seen recently";
  };

  const menuItems = [
    {
      key: "view-contact",
      label: "My Profile",
    },
    {
      key: "media",
      label: "Media, Links, and Docs",
    },
    {
      key: "mute",
      label: "Mute Notifications",
    },
  ];

  const handleMenuClick = ({ key }: { key: string }) => {
    if (key === "view-contact") {
      setIsProfileModalVisible(true);
    }
  };

  if (!chatId) {
    return (
      <Content className="flex items-center justify-center bg-gray-50 h-full">
        <div className="text-center">
          <div className="w-64 h-64 mx-auto mb-8 opacity-20">
            <svg viewBox="0 0 303 172" className="w-full h-full">
              <defs>
                <linearGradient id="a" x1="50%" x2="50%" y1="100%" y2="0%">
                  <stop
                    offset="0%"
                    stopColor="#1fa2f3"
                    stopOpacity=".08"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#1fa2f3"
                    stopOpacity=".02"
                  ></stop>
                </linearGradient>
              </defs>
              <path
                fill="url(#a)"
                d="M229.221 12.739c11.031 0 19.97 8.939 19.97 19.97v106.562c0 11.031-8.939 19.97-19.97 19.97H73.779c-11.031 0-19.97-8.939-19.97-19.97V32.709c0-11.031 8.939-19.97 19.97-19.97h155.442z"
              ></path>
              <path
                fill="#FFF"
                fillOpacity=".8"
                d="M229.221 12.739c11.031 0 19.97 8.939 19.97 19.97v106.562c0 11.031-8.939 19.97-19.97 19.97H73.779c-11.031 0-19.97-8.939-19.97-19.97V32.709c0-11.031 8.939-19.97 19.97-19.97h155.442z"
              ></path>
            </svg>
          </div>
          <h3 className="text-2xl font-light text-gray-600 mb-2">
            ChatApp Web
          </h3>
          <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
            Send and receive messages without keeping your phone online. Use
            ChatApp on up to 4 linked devices and 1 mobile phone.
          </p>
        </div>
      </Content>
    );
  }

  return (
    <Content className="flex flex-col h-full bg-gray-50">
      {/* Chat Header */}
      <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center space-x-3">
          {getChatAvatar()}
          <div>
            <h3 className="font-medium text-gray-900">{getChatName()}</h3>
            {!currentChat?.is_group && (
              <p className="text-sm text-gray-500">{getOnlineStatus()}</p>
            )}
            {currentChat?.is_group && (
              <p className="text-sm text-gray-500">
                {currentChat.chat_members.length} members
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            type="text"
            icon={<PhoneOutlined />}
            className="text-gray-600 hover:bg-gray-100 rounded-full w-10 h-10"
          />
          <Button
            onClick={toggleMute}
            icon={isMuted ? <BellFilled /> : <BellOutlined />}
          >
            {isMuted ? "Unmute" : "Mute"}
          </Button>
          <Button
            type="text"
            icon={<VideoCameraOutlined />}
            className="text-gray-600 hover:bg-gray-100 rounded-full w-10 h-10"
          />
          <Dropdown
            menu={{ items: menuItems, onClick: handleMenuClick }}
            placement="bottomRight"
          >
            <Button
              type="text"
              icon={<MoreOutlined />}
              className="text-gray-600 hover:bg-gray-100 rounded-full w-10 h-10"
            />
          </Dropdown>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 flex flex-col min-h-0 bg-chat-pattern">
        <MessageList chatId={chatId} refreshTrigger={refreshTrigger} />
        <MessageInput chatId={chatId} onMessageSent={handleMessageSent} />
      </div>
      <ProfileModal
        isProfileModalVisible={isProfileModalVisible}
        currentChat={currentChat}
        user={user}
        fetchChatDetails={fetchChatDetails}
        setIsProfileModalVisible={setIsProfileModalVisible}
      />
    </Content>
  );
}

interface ProfileModalProps {
  isProfileModalVisible: boolean;
  setIsProfileModalVisible: Dispatch<SetStateAction<boolean>>;
  currentChat: Chat | null;
  user: {
    id: string;
  } | null;
  fetchChatDetails: () => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({
  currentChat,
  user,
  fetchChatDetails,
  setIsProfileModalVisible,
  isProfileModalVisible,
}) => {
  if (!currentChat || currentChat.is_group) return null;

  const otherMember = currentChat.chat_members.find(
    (member) => member.profiles.id !== user?.id
  );

  const isViewingOwnProfile = otherMember?.profiles.id === user?.id;

  const [form] = Form.useForm();

  const handleUpdateProfile = async (values: any) => {
    const { error } = await supabase
      .from("profiles")
      .update(values)
      .eq("id", user?.id);

    if (!error) {
      console.log("Profile updated");
      fetchChatDetails();
      setIsProfileModalVisible(false);
    } else {
      console.log("Failed to update profile");
    }
  };

  return (
    <Modal
      open={isProfileModalVisible}
      onCancel={() => setIsProfileModalVisible(false)}
      onOk={() => {
        if (isViewingOwnProfile) form.submit();
        else setIsProfileModalVisible(false);
      }}
      title={isViewingOwnProfile ? "Your Profile" : "Contact Info"}
      okText={isViewingOwnProfile ? "Update" : "Close"}
    >
      <div className="text-center space-y-2">
        <Avatar
          size={64}
          src={otherMember?.profiles.avatar_url || "/avatar.jpg"}
        />
        <h3 className="text-lg font-semibold">
          {otherMember?.profiles.username || otherMember?.profiles.full_name}
        </h3>
        <p className="text-sm text-gray-500">{otherMember?.profiles.status}</p>
      </div>

      {isViewingOwnProfile && (
        <Form
          form={form}
          layout="vertical"
          className="mt-4"
          onFinish={handleUpdateProfile}
          initialValues={{
            full_name: otherMember?.profiles.full_name,
            username: otherMember?.profiles.username,
            avatar_url: otherMember?.profiles.avatar_url,
          }}
        >
          <Form.Item name="full_name" label="Full Name">
            <Input />
          </Form.Item>
          <Form.Item name="username" label="Username">
            <Input />
          </Form.Item>
          <Form.Item name="avatar_url" label="Avatar URL">
            <Input />
          </Form.Item>
        </Form>
      )}
    </Modal>
  );
};
