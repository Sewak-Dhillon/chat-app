"use client";

import { useState, useEffect } from "react";
import {
  Layout,
  List,
  Avatar,
  Button,
  Modal,
  Form,
  Input,
  Select,
  message,
  Badge,
} from "antd";
import {
  PlusOutlined,
  UserOutlined,
  TeamOutlined,
  MoreOutlined,
} from "@ant-design/icons";
import { Database, supabase } from "@/app/lib/supabase";
import { useAuth } from "@/app/hooks/useAuth";
import { notification } from "antd";
import toast from "react-hot-toast";

const { Sider } = Layout;
const { Option } = Select;
const { Search } = Input;

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

type Chat = Database["public"]["Tables"]["chats"]["Row"] & {
  chat_members: Array<{
    profiles: Profile;
  }>;
  last_message?: {
    content: string;
    created_at: string;
  };
  unread_count?: number;
};

interface ChatSidebarProps {
  selectedChatId: string | null;
  onChatSelect: (chatId: string) => void;
}

export default function ChatSidebar({
  selectedChatId,
  onChatSelect,
}: ChatSidebarProps) {
  const [chats, setChats] = useState<Chat[] | null>([]);
  const [filteredChats, setFilteredChats] = useState<Chat[] | undefined>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalType, setModalType] = useState<"direct" | "group">("direct");
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel("all-chats-listener")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        async (payload) => {
          const message = payload.new;

          if (message.sender_id === user.id) return;

          // Step 1: Check if user is a member and not muted
          const { data: member } = await supabase
            .from("chat_members")
            .select("is_muted")
            .eq("chat_id", message.chat_id)
            .eq("user_id", user.id)
            .single();

          if (!member || member.is_muted) return;

          // Step 2: Fetch sender's username
          const { data: senderProfile } = await supabase
            .from("profiles")
            .select("username")
            .eq("id", message.sender_id)
            .single();

          const senderName = senderProfile?.username || "Someone";

          // Step 3: Show toast notification
          toast.success(`New message from ${senderName}: ${message.content}`, {
            position: "top-center",
            duration: 3000,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    if (user) {
      fetchChats();
      fetchUsers();
    }
  }, [user]);

  useEffect(() => {
    if (searchText) {
      const filtered = chats?.filter((chat) => {
        const chatName = getChatName(chat).toLowerCase();
        return chatName.includes(searchText.toLowerCase());
      });
      setFilteredChats(filtered);
    } else {
      chats && setFilteredChats(chats);
    }
  }, [searchText, chats]);

  const fetchChats = async () => {
    if (!user) return;
    try {
      // STEP 1: Get all chat_ids for the current user
      const { data: memberships, error: memberErr } = await supabase
        .from("chat_members")
        .select("chat_id")
        .eq("user_id", user.id);

      if (memberErr) throw memberErr;

      const chatIds = memberships.map((m) => m.chat_id);

      // STEP 2: Get all chat info with all members' profiles
      const { data, error: chatErr } = await supabase
        .from("chats")
        .select(
          `
    *,
    chat_members (
      user_id,
      is_muted,
      profiles (
        id,
        username,
        status,
        avatar_url
      )
    )
  `
        )
        .in("id", chatIds)
        .order("updated_at", { ascending: false });

      if (chatErr) throw chatErr;

      const chatsWithLastMessageAndUnread = await Promise.all(
        (data || []).map(async (chat: Chat) => {
          // Get user's last_read_at
          const { data: memberData, error: memberError } = await supabase
            .from("chat_members")
            .select("last_read_at")
            .eq("chat_id", chat.id)
            .eq("user_id", user.id)
            .single();

          const lastReadAt = memberData?.last_read_at || "1970-01-01T00:00:00Z";

          // Count unread messages
          const { count: unreadCount, error: countError } = await supabase
            .from("messages")
            .select("*", { count: "exact", head: true })
            .eq("chat_id", chat.id)
            .gt("created_at", lastReadAt);

          // Get last unread message
          const { data: lastUnreadMessage } = await supabase
            .from("messages")
            .select("content, created_at")
            .eq("chat_id", chat.id)
            .gt("created_at", lastReadAt)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          let lastMessage = lastUnreadMessage;

          // If no unread message, fallback to latest message
          if (!lastMessage) {
            const { data: lastAnyMessage } = await supabase
              .from("messages")
              .select("content, created_at")
              .eq("chat_id", chat.id)
              .order("created_at", { ascending: false })
              .limit(1)
              .single();
            lastMessage = lastAnyMessage;
          }

          return {
            ...chat,
            unread_count: unreadCount ?? 0,
            last_message: lastMessage ?? undefined,
          };
        })
      );

      setChats(chatsWithLastMessageAndUnread);
    } catch (error) {
      console.error("Error fetching chats:", error);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .neq("id", user?.id);

      if (error) {
        console.log("Error fetching users:", error);
      } else {
        setUsers(data || []);
      }
    } catch (error) {
      console.log("Error fetching users:", error);
    }
  };

  const createDirectChat = async (otherUserId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc("create_direct_chat", {
        other_user_id: otherUserId,
      });

      if (error) {
        console.log("Error creating direct chat:", error);
      } else {
        fetchChats();
        onChatSelect(data);
      }
    } catch (error) {
      console.log("Error creating direct chat:", error);
    } finally {
      setLoading(false);
    }
  };

  const createGroupChat = async (values: {
    name: string;
    members: string[];
  }) => {
    setLoading(true);
    try {
      const { data: chat, error: chatError } = await supabase
        .from("chats")
        .insert({
          name: values.name,
          is_group: true,
          created_by: user?.id,
        })
        .select()
        .single();

      if (chatError) {
        console.log("Error creating group chat:", chatError);
        return;
      }

      const members = [user?.id, ...values.members].map((userId) => ({
        chat_id: chat.id,
        user_id: userId,
        role: userId === user?.id ? "admin" : "member",
      }));

      const { error: membersError } = await supabase
        .from("chat_members")
        .insert(members);

      if (membersError) {
        console.error("Error adding members:", membersError);
        message.error("Failed to add members to group");
      } else {
        message.success("Group chat created successfully");
        fetchChats();
        onChatSelect(chat.id);
      }
    } catch (error) {
      console.error("Error creating group chat:", error);
      message.error("Failed to create group chat");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChat = async (chatId: string) => {
    if (!user) return;
    const { error } = await supabase
      .from("chat_members")
      .update({ last_read_at: new Date().toISOString() })
      .eq("chat_id", chatId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating last_read_at:", error);
      return;
    }

    onChatSelect(chatId);

    fetchChats();
  };

  const handleCreateChat = async (values: any) => {
    if (modalType === "direct") {
      await createDirectChat(values.userId);
    } else {
      await createGroupChat(values);
    }
    setIsModalVisible(false);
    form.resetFields();
  };

  const getChatName = (chat: Chat) => {
    if (chat.is_group) {
      return chat.name || "Group Chat";
    }

    const otherMember = chat.chat_members.find(
      (member) => member.profiles.id !== user?.id
    );
    return (
      otherMember?.profiles.username ||
      otherMember?.profiles.full_name ||
      "Unknown User"
    );
  };

  const getChatAvatar = (chat: Chat) => {
    if (chat.is_group) {
      return (
        <Avatar
          src={"/avatar.jpg"}
          size={48}
          className="bg-green-500"
          icon={<TeamOutlined />}
        />
      );
    }

    const otherMember = chat.chat_members.find(
      (member) => member.profiles.id !== user?.id
    );
    return (
      <Avatar
        size={48}
        src={otherMember?.profiles.avatar_url || "/avatar.jpg"}
        className="bg-blue-500"
        icon={<UserOutlined />}
      />
    );
  };

  const formatLastMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    );

    if (diffInHours < 1) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffInHours < 24) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffInHours < 168) {
      // Less than a week
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };
  return (
    <>
      <Sider width={350} className="bg-white border-r border-gray-200 h-full">
        {/* Header */}
        <div className="h-16 bg-green-600 flex items-center justify-between px-4">
          <h2 className="text-white font-semibold text-lg">
            {user?.user_metadata?.username}
          </h2>
          <div className="flex items-center space-x-2">
            <Button
              type="text"
              icon={<PlusOutlined />}
              className="text-white hover:bg-green-700 border-0"
              onClick={() => {
                setModalType("direct");
                setIsModalVisible(true);
              }}
            />
            <Button
              type="text"
              icon={<MoreOutlined />}
              className="text-white hover:bg-green-700 border-0"
            />
          </div>
        </div>

        {/* Search */}
        <div className="p-3 bg-gray-50 border-b border-gray-200">
          <Search
            placeholder="Search chats..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="rounded-lg"
            allowClear
          />
        </div>

        {/* New Chat Buttons */}
        <div className="p-3 border-b border-gray-200 space-y-2">
          <Button
            type="default"
            icon={<UserOutlined />}
            onClick={() => {
              setModalType("direct");
              setIsModalVisible(true);
            }}
            className="w-full justify-start rounded-lg border-green-200 text-green-700 hover:bg-green-50"
            loading={loading}
          >
            New Chat
          </Button>
          <Button
            type="default"
            icon={<TeamOutlined />}
            onClick={() => {
              setModalType("group");
              setIsModalVisible(true);
            }}
            className="w-full justify-start rounded-lg border-green-200 text-green-700 hover:bg-green-50"
            loading={loading}
          >
            New Group
          </Button>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          <List
            dataSource={filteredChats}
            renderItem={(chat) => (
              <List.Item
                className={`cursor-pointer hover:bg-gray-50 transition-colors duration-200 px-4 py-3 border-0 ${
                  selectedChatId === chat.id
                    ? "bg-green-50 border-r-4 border-r-green-500"
                    : ""
                }`}
                onClick={() => handleOpenChat(chat.id)}
              >
                <div className="flex items-center space-x-3 w-full">
                  <div className="relative">
                    {getChatAvatar(chat)}
                    {!chat.is_group && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-gray-900 truncate">
                        {getChatName(chat)}
                      </h3>
                      {chat.last_message && (
                        <span className="text-xs text-gray-500 ml-2">
                          {formatLastMessageTime(chat.last_message.created_at)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-1">
                      <p className="text-sm text-gray-600 truncate">
                        {chat.last_message?.content || "No messages yet"}
                      </p>

                      {typeof chat.unread_count === "number" &&
                        chat.unread_count > 0 && (
                          <Badge
                            count={chat.unread_count}
                            className="ml-2"
                            style={{ backgroundColor: "#10b981" }}
                          />
                        )}
                    </div>
                  </div>
                </div>
              </List.Item>
            )}
          />
        </div>
      </Sider>

      <Modal
        title={
          <div className="flex items-center space-x-2">
            {modalType === "direct" ? <UserOutlined /> : <TeamOutlined />}
            <span>
              {modalType === "direct" ? "Start New Chat" : "Create Group Chat"}
            </span>
          </div>
        }
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        className="rounded-lg"
      >
        <Form
          form={form}
          onFinish={handleCreateChat}
          layout="vertical"
          className="mt-4"
        >
          {modalType === "direct" ? (
            <Form.Item
              name="userId"
              label="Select Contact"
              rules={[{ required: true, message: "Please select a contact!" }]}
            >
              <Select
                placeholder="Choose someone to chat with"
                className="rounded-lg"
                showSearch
                optionFilterProp="children"
              >
                {users.map((user) => (
                  <Option key={user.id} value={user.id}>
                    <div className="flex items-center space-x-2">
                      <Avatar
                        src={user.avatar_url}
                        icon={<UserOutlined />}
                        size="small"
                      />
                      <span>{user.username || user.full_name}</span>
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>
          ) : (
            <>
              <Form.Item
                name="name"
                label="Group Name"
                rules={[
                  { required: true, message: "Please enter group name!" },
                ]}
              >
                <Input placeholder="Enter group name" className="rounded-lg" />
              </Form.Item>

              <Form.Item
                name="members"
                label="Add Members"
                rules={[
                  {
                    required: true,
                    message: "Please select at least one member!",
                  },
                ]}
              >
                <Select
                  mode="multiple"
                  placeholder="Select members to add"
                  className="rounded-lg"
                  showSearch
                  optionFilterProp="children"
                >
                  {users.map((user) => (
                    <Option key={user.id} value={user.id}>
                      <div className="flex items-center space-x-2">
                        <Avatar
                          src={user.avatar_url}
                          icon={<UserOutlined />}
                          size="small"
                        />
                        <span>{user.username || user.full_name}</span>
                      </div>
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </>
          )}

          <Form.Item className="mb-0 mt-6">
            <Button
              type="primary"
              htmlType="submit"
              className="w-full h-10 rounded-lg bg-green-600 hover:bg-green-700 border-green-600"
              loading={loading}
            >
              {modalType === "direct" ? "Start Chat" : "Create Group"}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
