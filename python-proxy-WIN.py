#!/usr/bin/env python3
"""
Configurable Python proxy server that forwards requests to WSL Vite server
Run this on Windows to proxy external traffic to WSL
Supports both HTTP and HTTPS modes via --https flag
"""
import argparse
import socket
import ssl
import threading
import time

WSL_HOST = '172.25.83.89'
PORT = 5173  # Standard Vite port used for both proxy and WSL

def handle_client(client_socket, client_addr):
    """Handle incoming client connection and proxy to WSL HTTP server"""
    print(f"[{time.strftime('%H:%M:%S')}] New connection from {client_addr[0]}:{client_addr[1]}")
    
    try:
        # Connect to WSL Vite HTTP server (SSL termination at proxy)
        wsl_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        wsl_socket.connect((WSL_HOST, PORT))
        print(f"[{time.strftime('%H:%M:%S')}] Connected to WSL HTTP {WSL_HOST}:{PORT}")
        
        # Forward data in both directions
        def forward_data(source, destination, direction):
            try:
                while True:
                    data = source.recv(4096)
                    if not data:
                        break
                    destination.send(data)
            except Exception as e:
                print(f"[{time.strftime('%H:%M:%S')}] {direction} error: {e}")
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

def main():
    """Main proxy server"""
    # Parse command line arguments
    parser = argparse.ArgumentParser(description='Python proxy server for WSL Vite')
    parser.add_argument('--https', action='store_true', help='Use HTTPS mode (default: HTTP)')
    args = parser.parse_args()
    
    # Create server socket
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(('0.0.0.0', PORT))
    server.listen(5)
    
    if args.https:
        # HTTPS mode - wrap with SSL
        ssl_context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        ssl_context.load_cert_chain('dev-certs/server.crt', 'dev-certs/server.key')
        server = ssl_context.wrap_socket(server, server_side=True)
        protocol = "HTTPS"
        url_protocol = "https"
    else:
        # HTTP mode - plain socket
        protocol = "HTTP"
        url_protocol = "http"
    
    try:
        print(f"[OK] Python {protocol} Proxy Server listening on 0.0.0.0:{PORT}")
        print(f"     Forwarding to WSL HTTP: {WSL_HOST}:{PORT}")
        print(f"     External access: {url_protocol}://192.168.86.3:{PORT}")
        if args.https:
            print(f"     SSL termination: dev-certs/server.crt (self-signed)")
        print(f"     Stop with Ctrl+C")
        print()
        
        while True:
            try:
                client_socket, client_addr = server.accept()
                
                # Handle each client in a separate thread
                client_thread = threading.Thread(target=handle_client, args=(client_socket, client_addr))
                client_thread.daemon = True
                client_thread.start()
                
            except ssl.SSLError as e:
                print(f"[WARNING] SSL connection failed: {e}")
                continue
            except Exception as e:
                print(f"[WARNING] Connection error: {e}")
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

if __name__ == "__main__":
    main()