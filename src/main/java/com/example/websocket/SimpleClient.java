package com.example.websocket;

import javax.websocket.CloseReason;
import javax.websocket.ContainerProvider;
import javax.websocket.OnClose;
import javax.websocket.OnError;
import javax.websocket.OnMessage;
import javax.websocket.OnOpen;
import javax.websocket.Session;
import javax.websocket.client.ClientEndpoint;
import javax.websocket.client.WebSocketClient;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URI;

/**
 * 简易命令行 WebSocket 客户端，用于连接 {@link ChatEndpoint}。
 *
 * 运行: java -cp ... com.example.websocket.SimpleClient ws://localhost:8025/ws/chat/alice
 */
@ClientEndpoint
public class SimpleClient {

    @OnOpen
    public void onOpen(Session session) {
        System.out.println("已连接：" + session.getRequestURI());
    }

    @OnMessage
    public void onMessage(String message) {
        System.out.println("收到: " + message);
    }

    @OnClose
    public void onClose(Session session, CloseReason reason) {
        System.out.println("连接关闭：" + reason);
    }

    @OnError
    public void onError(Throwable t) {
        System.err.println("错误：" + t.getMessage());
    }

    public static void main(String[] args) throws Exception {
        if (args.length < 1) {
            System.err.println("用法: SimpleClient <uri>");
            System.err.println("示例: SimpleClient ws://localhost:8025/ws/chat/alice");
            System.exit(1);
        }

        URI uri = URI.create(args[0]);
        WebSocketClient client = ContainerProvider.getWebSocketContainer();
        Session session = client.connectToServer(new SimpleClient(), uri);

        System.out.println("输入消息回车发送，输入 exit 退出：");
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        try {
            String line;
            while ((line = reader.readLine()) != null) {
                if ("exit".equalsIgnoreCase(line)) {
                    break;
                }
                session.getBasicRemote().sendText(line);
            }
        } finally {
            session.close();
            client.shutdown();
        }
    }
}
