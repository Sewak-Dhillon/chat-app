"use client";

import type React from "react";
import { useState, useRef } from "react";
import { Input, Button, Modal, message } from "antd";
import {
  SendOutlined,
  PaperClipOutlined,
  SmileOutlined,
} from "@ant-design/icons";
import { Picker } from 'emoji-mart'
import 'emoji-mart/css/emoji-mart.css'

import { supabase } from "@/app/lib/supabase";
import { uploadToCloudinary } from "@/app/lib/cloudinary";
import { useAuth } from "@/app/hooks/useAuth";
const { TextArea } = Input;

interface MessageInputProps {
  chatId: string;
  onMessageSent: () => void;
}

export default function MessageInput({
  chatId,
  onMessageSent,
}: MessageInputProps) {
  const [messageText, setMessageText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewFile, setPreviewFile] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const textareaRef = useRef<any>(null);

  const sendMessage = async (
    content?: string,
    mediaUrl?: string,
    mediaType?: string,
    fileName?: string,
    fileSize?: number
  ) => {
    if (!content && !mediaUrl) return;

    const { error } = await supabase.from("messages").insert({
      chat_id: chatId,
      sender_id: user?.id!,
      content: content || null,
      message_type: mediaUrl ? mediaType?.split("/")[0] || "file" : "text",
      media_url: mediaUrl || null,
      media_type: mediaType || null,
      file_name: fileName || null,
      file_size: fileSize || null,
    });

    if (error) {
      message.error("Failed to send message");
    } else {
      setMessageText("");
      onMessageSent();
    }
  };

  const handleSendMessage = () => {
    if (messageText.trim()) {
      sendMessage(messageText.trim());
    }
  };

  const handleEmojiSelect = (emoji: any) => {
    const emojiSymbol = emoji.native;
    const textarea = textareaRef.current?.resizableTextArea?.textArea;

    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newText =
        messageText.slice(0, start) + emojiSymbol + messageText.slice(end);
      setMessageText(newText);

      // Move cursor after emoji
      setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd =
          start + emojiSymbol.length;
      }, 0);
    }

    setShowEmojiPicker(false);
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);

    try {
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        message.error("File size must be less than 10MB");
        return;
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "video/mp4",
        "video/webm",
        "video/quicktime",
        "audio/mp3",
        "audio/wav",
        "audio/ogg",
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];

      if (!allowedTypes.includes(file.type)) {
        message.error("File type not supported");
        return;
      }

      const result = await uploadToCloudinary(file);
      await sendMessage(
        `${
          file.type.startsWith("image/")
            ? "📷 Photo"
            : file.type.startsWith("video/")
            ? "🎥 Video"
            : "📄 " + file.name
        }`,
        result.url,
        file.type,
        file.name,
        file.size
      );
      message.success("File uploaded successfully");
    } catch (error) {
      console.error("Upload error:", error);
      message.error(
        error instanceof Error ? error.message : "Failed to upload file"
      );
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith("image/") || file.type.startsWith("video/")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setPreviewFile({
            file,
            url: e.target?.result,
            type: file.type,
          });
          setPreviewVisible(true);
        };
        reader.readAsDataURL(file);
      } else {
        handleFileUpload(file);
      }
    }
  };

  const handlePreviewConfirm = () => {
    if (previewFile) {
      handleFileUpload(previewFile.file);
      setPreviewVisible(false);
      setPreviewFile(null);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <>
      <div className="bg-white border-t border-gray-200 p-4">
        <div className="flex gap-1">
          <Button
            type="text"
            icon={<PaperClipOutlined />}
            onClick={() => fileInputRef.current?.click()}
            loading={uploading}
            className="text-gray-500 hover:bg-gray-100 rounded-full"
          />

          <div className="flex flex-1 flex-row-reverse gap-1">
            <TextArea
              ref={textareaRef}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message"
              autoSize={{ minRows: 1, maxRows: 4 }}
              className="resize-none rounded-3xl border-gray-300 pr-12"
              style={{ paddingRight: "48px" }}
            />
            <div className="relative">
              <Button
                type="text"
                icon={<SmileOutlined />}
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="text-gray-500 hover:bg-gray-100 rounded-full w-8 h-8"
              />
              {showEmojiPicker && (
                <div className="absolute bottom-12 left-0 z-50">
                  <Picker onSelect={handleEmojiSelect} />
                </div>
              )}
            </div>
          </div>

          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSendMessage}
            className="bg-green-600 hover:bg-green-700 border-green-600 hover:border-green-700 rounded-full"
          />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          style={{ display: "none" }}
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
        />
      </div>

      <Modal
        title="Send Media"
        open={previewVisible}
        onOk={handlePreviewConfirm}
        onCancel={() => {
          setPreviewVisible(false);
          setPreviewFile(null);
        }}
        okText="Send"
        cancelText="Cancel"
        okButtonProps={{
          className: "bg-green-600 hover:bg-green-700 border-green-600",
        }}
      >
        {previewFile && (
          <div className="text-center">
            {previewFile.type.startsWith("image/") ? (
              <img
                src={previewFile.url || "/placeholder.svg"}
                alt="Preview"
                className="max-w-full max-h-96 object-contain rounded-lg"
              />
            ) : previewFile.type.startsWith("video/") ? (
              <video
                src={previewFile.url}
                controls
                className="max-w-full max-h-96 rounded-lg"
              />
            ) : null}
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <p className="font-medium text-gray-800">
                {previewFile.file.name}
              </p>
              <p className="text-sm text-gray-600">
                {(previewFile.file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
