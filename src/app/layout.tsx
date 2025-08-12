import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { ConfigProvider } from "antd"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Chat App",
  description: "A modern chat application with group and direct messaging",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ConfigProvider
          theme={{
            token: {
              colorPrimary: "#3b82f6",
            },
          }}
        >
          {children}
        </ConfigProvider>
      </body>
    </html>
  )
}
