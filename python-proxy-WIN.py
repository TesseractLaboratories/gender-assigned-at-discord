#!/usr/bin/env python3
"""
Simple Python HTTPS proxy server that forwards requests to WSL Vite server
Run this on Windows to proxy external traffic to WSL
"""
import socket
import ssl
import threading
import time

WSL_HOST = '172.25.83.89'
PORT = 5173  # Standard Vite port used for both proxy and WSL

def handle_client(client_socket, client_addr):
    """Handle incoming HTTPS client connection and proxy to WSL HTTPS server"""
    print(f"[{time.strftime('%H:%M:%S')}] New HTTPS connection from {client_addr[0]}:{client_addr[1]}")
    
    try:
        # Create SSL context for WSL connection
        ssl_context = ssl.create_default_context()
        ssl_context.check_hostname = False
        ssl_context.verify_mode = ssl.CERT_NONE  # Accept self-signed certificate
        ssl_context.set_ciphers('DEFAULT@SECLEVEL=1')  # Lower security level for self-signed certs
        
        # Connect to WSL Vite HTTPS server
        wsl_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        wsl_ssl_socket = ssl_context.wrap_socket(wsl_socket)
        wsl_ssl_socket.connect((WSL_HOST, PORT))
        print(f"[{time.strftime('%H:%M:%S')}] Connected to WSL HTTPS {WSL_HOST}:{PORT}")
        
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
        client_to_wsl = threading.Thread(target=forward_data, args=(client_socket, wsl_ssl_socket, "Client->WSL"))
        wsl_to_client = threading.Thread(target=forward_data, args=(wsl_ssl_socket, client_socket, "WSL->Client"))
        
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
    """Main HTTPS proxy server"""
    # Create server socket
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    
    # Create SSL context for server
    ssl_context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
    ssl_context.load_cert_chain('dev-certs/server.crt', 'dev-certs/server.key')
    
    try:
        server.bind(('0.0.0.0', PORT))
        server.listen(5)
        
        # Wrap server socket with SSL
        ssl_server = ssl_context.wrap_socket(server, server_side=True)
        
        print(f"[OK] Python HTTPS Proxy Server listening on 0.0.0.0:{PORT}")
        print(f"     Forwarding to WSL HTTPS: {WSL_HOST}:{PORT}")
        print(f"     External access: https://192.168.86.3:{PORT}")
        print(f"     Certificate: dev-certs/server.crt (self-signed)")
        print(f"     Stop with Ctrl+C")
        print()
        
        while True:
            client_socket, client_addr = ssl_server.accept()
            
            # Handle each client in a separate thread
            client_thread = threading.Thread(target=handle_client, args=(client_socket, client_addr))
            client_thread.daemon = True
            client_thread.start()
            
    except KeyboardInterrupt:
        print("\n[STOP] Stopping HTTPS proxy server...")
    except Exception as e:
        print(f"[ERROR] Server error: {e}")
    finally:
        try:
            server.close()
        except:
            pass

if __name__ == "__main__":
    main()