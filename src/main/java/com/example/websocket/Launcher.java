package com.example.websocket;

import org.glassfish.tyrus.server.Server;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.Collections;
import java.util.Map;

/**
 * 内嵌 HTTP/WebSocket 服务器启动器。
 * 不依赖 Tomcat / Undertow / Jetty 等外部容器，用 Tyrus 自带的独立服务器即可启动。
 *
 * Java 8 + javax.websocket + Tyrus 2.1.5
 */
public class Launcher {

    private static final String HOST = "0.0.0.0";
    private static final int PORT = 8025;
    private static final String CONTEXT_PATH = "/";

    public static void main(String[] args) throws Exception {
        Map<String, Object> properties = Collections.emptyMap();
        Server server = new Server(HOST, PORT, CONTEXT_PATH, properties, ChatEndpoint.class);

        server.start();
        System.out.println("WebSocket 服务已启动：ws://localhost:" + PORT + "/ws/chat/{username}");
        System.out.println("按回车停止服务...");

        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        try {
            reader.readLine();
        } finally {
            server.stop();
            System.out.println("服务已停止。");
        }
    }
}
