#!/usr/bin/env python3
"""
Simple Python proxy server that forwards requests to WSL Vite server
Run this on Windows to proxy external traffic to WSL
"""
import socket
import threading
import time

WSL_HOST = '172.25.83.89'
PORT = 5173  # Standard Vite port used for both proxy and WSL

def handle_client(client_socket, client_addr):
    """Handle incoming client connection and proxy to WSL"""
    print(f"[{time.strftime('%H:%M:%S')}] New connection from {client_addr[0]}:{client_addr[1]}")
    
    try:
        # Connect to WSL Vite server
        wsl_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        wsl_socket.connect((WSL_HOST, PORT))
        print(f"[{time.strftime('%H:%M:%S')}] Connected to WSL {WSL_HOST}:{PORT}")
        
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
                source.close()
                destination.close()
        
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
    # Create server socket
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    
    try:
        server.bind(('0.0.0.0', PORT))
        server.listen(5)
        print(f"[OK] Python Proxy Server listening on 0.0.0.0:{PORT}")
        print(f"     Forwarding to WSL: {WSL_HOST}:{PORT}")
        print(f"     External access: http://192.168.86.3:{PORT}")
        print(f"     Stop with Ctrl+C")
        print()
        
        while True:
            client_socket, client_addr = server.accept()
            
            # Handle each client in a separate thread
            client_thread = threading.Thread(target=handle_client, args=(client_socket, client_addr))
            client_thread.daemon = True
            client_thread.start()
            
    except KeyboardInterrupt:
        print("\n[STOP] Stopping proxy server...")
    except Exception as e:
        print(f"[ERROR] Server error: {e}")
    finally:
        server.close()

if __name__ == "__main__":
    main()