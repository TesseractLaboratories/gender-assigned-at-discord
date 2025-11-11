#!/usr/bin/env python3 -u
"""
Configurable Python proxy server that forwards requests to WSL Vite server
Run this on Windows to proxy external traffic to WSL
Supports both HTTP and HTTPS modes via --https flag
"""

# Test if script even starts
print("SCRIPT STARTING", flush=True)

import argparse
import signal
import socket
import ssl
import sys
import threading
import time

print("IMPORTS COMPLETE", flush=True)

WSL_HOST = '172.25.83.89'
PROXY_PORT = 5174    # Port proxy listens on (where router forwards traffic from 32000)
VITE_PORT = 5173     # Port Vite runs on (default port)

print("CONSTANTS SET", flush=True)

def handle_client(client_socket, client_addr):
    """Handle incoming client connection and proxy to WSL HTTP server"""
    print(f"[{time.strftime('%H:%M:%S')}] New connection from {client_addr[0]}:{client_addr[1]}")
    
    # Enable keep-alive and optimize for large transfers
    client_socket.setsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE, 1)
    client_socket.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
    # Increase socket buffer sizes for large responses
    client_socket.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 262144)  # 256KB receive buffer
    client_socket.setsockopt(socket.SOL_SOCKET, socket.SO_SNDBUF, 262144)  # 256KB send buffer
    
    try:
        # Connect to WSL Vite HTTP server (SSL termination at proxy)
        wsl_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        
        # Enable TCP keep-alive to maintain connections
        wsl_socket.setsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE, 1)
        
        # Set TCP_NODELAY to reduce latency for small packets
        wsl_socket.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        
        # Increase socket buffer sizes for large responses
        wsl_socket.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 262144)  # 256KB receive buffer
        wsl_socket.setsockopt(socket.SOL_SOCKET, socket.SO_SNDBUF, 262144)  # 256KB send buffer
        
        wsl_socket.connect((WSL_HOST, VITE_PORT))
        print(f"[{time.strftime('%H:%M:%S')}] Connected to WSL HTTP {WSL_HOST}:{VITE_PORT} (keep-alive enabled)")
        
        # Forward data in both directions with better error handling
        def forward_data(source, destination, direction):
            try:
                while True:
                    data = source.recv(65536)  # 64KB buffer for large HTTP responses
                    if not data:
                        print(f"[{time.strftime('%H:%M:%S')}] {direction} connection closed by peer")
                        break
                    destination.sendall(data)  # Ensure all data is sent
            except (ConnectionResetError, ConnectionAbortedError, OSError) as e:
                print(f"[{time.strftime('%H:%M:%S')}] {direction} connection reset: {type(e).__name__}")
            except Exception as e:
                print(f"[{time.strftime('%H:%M:%S')}] {direction} unexpected error: {e}")
            finally:
                try:
                    source.close()
                except:
                    pass
                try:
                    destination.close()
                except:
                    pass
        
        # Start forwarding threads
        client_to_wsl = threading.Thread(target=forward_data, args=(client_socket, wsl_socket, "Client->WSL"))
        wsl_to_client = threading.Thread(target=forward_data, args=(wsl_socket, client_socket, "WSL->Client"))
        
        client_to_wsl.daemon = True
        wsl_to_client.daemon = True
        
        client_to_wsl.start()
        wsl_to_client.start()
        
        # Wait for threads to complete
        client_to_wsl.join()
        wsl_to_client.join()
        
    except Exception as e:
        print(f"[{time.strftime('%H:%M:%S')}] Proxy error: {e}")
    finally:
        try:
            client_socket.close()
        except:
            pass
        print(f"[{time.strftime('%H:%M:%S')}] Connection from {client_addr[0]}:{client_addr[1]} closed")

def signal_handler(sig, frame):
    """Handle Ctrl+C gracefully"""
    print("\n[STOP] Received interrupt signal, shutting down...")
    sys.exit(0)

def main():
    """Main proxy server"""
    # Set up signal handler for graceful shutdown
    signal.signal(signal.SIGINT, signal_handler)
    
    # Parse command line arguments
    parser = argparse.ArgumentParser(description='Python proxy server for WSL Vite')
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--http', action='store_true', help='Use HTTP mode')
    group.add_argument('--https', action='store_true', help='Use HTTPS mode')
    args = parser.parse_args()
    
    use_https = args.https
    print(f"[DEBUG] Arguments parsed, HTTPS mode: {use_https}")
    
    # Create server socket
    print(f"[DEBUG] Creating server socket on port {PROXY_PORT}")
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(('0.0.0.0', PROXY_PORT))
    server.listen(5)
    print(f"[DEBUG] Server socket created and listening")
    
    if use_https:
        # HTTPS mode - wrap with SSL
        print(f"[DEBUG] Setting up SSL context")
        ssl_context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        ssl_context.load_cert_chain('dev-certs/server.crt', 'dev-certs/server.key')
        server = ssl_context.wrap_socket(server, server_side=True)
        protocol = "HTTPS"
        url_protocol = "https"
        print(f"[DEBUG] SSL context applied")
    else:
        # HTTP mode - plain socket
        protocol = "HTTP"
        url_protocol = "http"
        print(f"[DEBUG] Using plain HTTP socket")
    
    try:
        print(f"[OK] Python {protocol} Proxy Server listening on 0.0.0.0:{PROXY_PORT}", flush=True)
        print(f"     Forwarding to WSL HTTP: {WSL_HOST}:{VITE_PORT}", flush=True)
        print(f"     External access: {url_protocol}://192.168.86.3:{PROXY_PORT}", flush=True)
        if use_https:
            print(f"     SSL termination: dev-certs/server.crt (self-signed)", flush=True)
        print(f"     Stop with Ctrl+C", flush=True)
        print(flush=True)
        
        # Set socket timeout so accept() doesn't block forever
        server.settimeout(1.0)  # 1 second timeout
        
        print(f"[DEBUG] Entering main accept loop", flush=True)
        while True:
            try:
                client_socket, client_addr = server.accept()
                print(f"[DEBUG] Got connection from {client_addr}", flush=True)
                
                # Handle each client in a separate thread
                client_thread = threading.Thread(target=handle_client, args=(client_socket, client_addr))
                client_thread.daemon = True
                client_thread.start()
                print(f"[DEBUG] Started thread for {client_addr}", flush=True)
                
            except socket.timeout:
                # Timeout is normal - allows checking for Ctrl+C
                continue
            except ssl.SSLError as e:
                print(f"[WARNING] SSL connection failed: {e}", flush=True)
                continue
            except Exception as e:
                print(f"[WARNING] Connection error: {e}", flush=True)
                continue
            
    except KeyboardInterrupt:
        print(f"\n[STOP] Stopping {protocol} proxy server...")
    except Exception as e:
        print(f"[ERROR] Server error: {e}")
    finally:
        try:
            server.close()
        except:
            pass

print("ABOUT TO CHECK __name__", flush=True)

if __name__ == "__main__":
    print("CALLING MAIN FUNCTION", flush=True)
    main()
    print("MAIN FUNCTION RETURNED", flush=True)