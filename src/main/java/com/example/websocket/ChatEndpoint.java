package com.example.websocket;

import javax.websocket.OnClose;
import javax.websocket.OnError;
import javax.websocket.OnMessage;
import javax.websocket.OnOpen;
import javax.websocket.Session;
import javax.websocket.server.PathParam;
import javax.websocket.server.ServerEndpoint;
import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/**
 * 聊天室 WebSocket 端点。
 *
 * 路径   : ws://host:port/ws/chat/{username}
 * 功能   : 接收客户端消息并广播给所有已连接用户；支持单播（@用户名 消息）。
 *
 * 生命周期:
 *   @OnOpen    - 客户端建立连接
 *   @OnMessage - 收到文本消息
 *   @OnError   - 发生错误
 *   @OnClose   - 连接关闭
 */
@ServerEndpoint("/ws/chat/{username}")
public class ChatEndpoint {

    /** 所有在线会话：key=username, value=Session。线程安全。 */
    private static final ConcurrentMap<String, Session> ONLINE_USERS = new ConcurrentHashMap<String, Session>();

    private String username;

    @OnOpen
    public void onOpen(@PathParam("username") String username, Session session) throws IOException {
        this.username = username;
        ONLINE_USERS.put(username, session);
        session.setMaxIdleTimeout(0); // 0 = 不超时，实际生产建议设 5~30 分钟
        broadcast("【系统】" + username + " 加入聊天室，当前在线：" + ONLINE_USERS.size());
    }

    @OnMessage
    public void onMessage(String message, Session session) {
        // 单播格式: @其他用户 你好
        if (message.startsWith("@")) {
            int space = message.indexOf(' ');
            if (space > 1) {
                String target = message.substring(1, space);
                String content = message.substring(space + 1);
                Session targetSession = ONLINE_USERS.get(target);
                if (targetSession != null && targetSession.isOpen()) {
                    sendTo(targetSession, "[" + username + " -> " + target + "] " + content);
                } else {
                    sendTo(session, "【系统】用户 " + target + " 不在线");
                }
                return;
            }
        }
        broadcast("[" + username + "] " + message);
    }

    @OnError
    public void onError(Throwable t, Session session) {
        System.err.println("session=" + (session == null ? "?" : session.getId()) + " error: " + t.getMessage());
    }

    @OnClose
    public void onClose(Session session) throws IOException {
        ONLINE_USERS.remove(username);
        broadcast("【系统】" + username + " 离开聊天室，当前在线：" + ONLINE_USERS.size());
    }

    // ---------- 辅助方法 ----------

    private static void broadcast(String text) {
        for (Session send : ONLINE_USERS.values()) {
            sendTo(send, text);
        }
    }

    private static void sendTo(Session session, String text) {
        if (session != null && session.isOpen()) {
            try {
                session.getBasicRemote().sendText(text);
            } catch (IOException e) {
                System.err.println("send failed: " + e.getMessage());
            }
        }
    }
}
