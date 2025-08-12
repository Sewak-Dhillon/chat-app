"use client"

import { useState } from "react"
import { Layout } from "antd"
import { UserOutlined, LogoutOutlined, SettingOutlined } from "@ant-design/icons"
import { useAuth } from "./hooks/useAuth"
import AuthForm from "./components/auth/AuthForm"
import ChatSidebar from "./components/chat/ChatSideBar"
import ChatWindow from "./components/chat/ChatWindow"
import { Toaster } from "react-hot-toast"


const { Header } = Layout

export default function Home() {
  const { user, loading, signOut } = useAuth()
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-lg text-gray-600">Loading ChatApp...</div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthForm />
  }

  const handleSignOut = async () => {
    await signOut()
  }

  const userMenuItems = [
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "Profile",
    },
    {
      key: "settings",
      icon: <SettingOutlined />,
      label: "Settings",
    },
    {
      type: "divider" as const,
    },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Sign Out",
      onClick: handleSignOut,
    },
  ]

  return (
    <Layout className="h-screen bg-gray-100">
       <Toaster position="top-right" />
      <Layout className="flex-1 shadow-lg bg-white rounded-lg m-2 overflow-hidden">
        <ChatSidebar selectedChatId={selectedChatId} onChatSelect={setSelectedChatId} />
        <ChatWindow chatId={selectedChatId} />
      </Layout>
    </Layout>
  )
}
