"use client";

import { useState } from "react";
import { Form, Input, Button, Card, Tabs, message } from "antd";
import {
  UserOutlined,
  LockOutlined,
  MailOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import { useAuth } from "@/app/hooks/useAuth";

export default function AuthForm() {
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();

  const handleSignIn = async (values: { email: string; password: string }) => {
    setLoading(true);
    const { error } = await signIn(values.email, values.password);

    if (error) {
      console.error(error.message);
    } else {
      console.log("Welcome back!");
    }
    setLoading(false);
  };

  const handleSignUp = async (values: {
    email: string;
    password: string;
    username: string;
    fullName: string;
  }) => {
    setLoading(true);
    const { error } = await signUp(
      values.email,
      values.password,
      values.username,
      values.fullName
    );

    if (error) {
      console.error(error.message);
    } else {
      message.success("Account created! Please check your email to verify.");
    }
    setLoading(false);
  };

  const tabItems = [
    {
      key: "signin",
      label: "Sign In",
      children: (
        <Form onFinish={handleSignIn} layout="vertical" className="space-y-4">
          <Form.Item
            name="email"
            rules={[
              { required: true, message: "Please input your email!" },
              { type: "email", message: "Please enter a valid email!" },
            ]}
          >
            <Input
              prefix={<MailOutlined className="text-gray-400" />}
              placeholder="Email address"
              size="large"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: "Please input your password!" }]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-gray-400" />}
              placeholder="Password"
              size="large"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item className="mb-0">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              className="w-full h-12 rounded-lg bg-green-600 hover:bg-green-700 border-green-600 hover:border-green-700 font-medium"
            >
              Sign In
            </Button>
          </Form.Item>
        </Form>
      ),
    },
    {
      key: "signup",
      label: "Sign Up",
      children: (
        <Form onFinish={handleSignUp} layout="vertical" className="space-y-4">
          <Form.Item
            name="fullName"
            rules={[
              { required: true, message: "Please input your full name!" },
            ]}
          >
            <Input
              prefix={<UserOutlined className="text-gray-400" />}
              placeholder="Full Name"
              size="large"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item
            name="username"
            rules={[{ required: true, message: "Please input your username!" }]}
          >
            <Input
              prefix={<UserOutlined className="text-gray-400" />}
              placeholder="Username"
              size="large"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item
            name="email"
            rules={[
              { required: true, message: "Please input your email!" },
              { type: "email", message: "Please enter a valid email!" },
            ]}
          >
            <Input
              prefix={<MailOutlined className="text-gray-400" />}
              placeholder="Email address"
              size="large"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: "Please input your password!" },
              { min: 6, message: "Password must be at least 6 characters!" },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-gray-400" />}
              placeholder="Password (min 6 characters)"
              size="large"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item className="mb-0">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              className="w-full h-12 rounded-lg bg-green-600 hover:bg-green-700 border-green-600 hover:border-green-700 font-medium"
            >
              Create Account
            </Button>
          </Form.Item>
        </Form>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-full mb-4">
            <MessageOutlined className="text-2xl text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">ChatApp</h1>
          <p className="text-gray-600">Connect with friends and family</p>
        </div>

        <Card className="shadow-xl border-0 rounded-2xl overflow-hidden">
          <Tabs
            defaultActiveKey="signin"
            centered
            items={tabItems}
            className="auth-tabs"
          />
        </Card>

        <div className="text-center mt-6 text-sm text-gray-500">
          <p>
            By signing up, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}
