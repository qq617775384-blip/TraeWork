package com.example.websocket;

import org.glassfish.tyrus.server.Server;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.Collections;

/**
 * 内嵌 HTTP/WebSocket 服务器启动器。
 * 不依赖 Tomcat / Undertow / Jetty 等外部容器，用 Tyrus 自带的独立服务器即可启动。
 */
public class Launcher {

    private static final String HOST = "0.0.0.0";
    private static final int PORT = 8025;
    private static final String CONTEXT_PATH = "/";

    public static void main(String[] args) throws Exception {
        Server server = new Server(HOST, PORT, CONTEXT_PATH,
                Collections.emptyMap(),
                ChatEndpoint.class);

        server.start();
        System.out.println("WebSocket 服务已启动：ws://localhost:" + PORT + "/ws/chat/{username}");
        System.out.println("浏览器测试页面：直接访问同端口的 http 即可（如需静态页可自行扩展）");
        System.out.println("按回车停止服务...");

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(System.in))) {
            reader.readLine();
        } finally {
            server.stop();
            System.out.println("服务已停止。");
        }
    }
}
