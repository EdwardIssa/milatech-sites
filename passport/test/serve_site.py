import http.server,socketserver,os,sys,json
ROOT=r'D:\Dev\mila-growth\passport\site'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,path):
        path=path.split('?')[0].split('#')[0]
        if path=='/': return os.path.join(ROOT,'index.html')
        p=os.path.join(ROOT,path.lstrip('/').replace('/',os.sep))
        if os.path.isfile(p): return p
        if os.path.isfile(p+'.html'): return p+'.html'
        return p
    def do_GET(self):
        if self.path.startswith('/api/license'):
            b=json.dumps({'valid':'MILA-TEST' in self.path}).encode(); self.send_response(200); self.send_header('content-type','application/json'); self.end_headers(); self.wfile.write(b); return
        return super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control','no-store'); self.send_header('Permissions-Policy','camera=(self)'); super().end_headers()
socketserver.TCPServer.allow_reuse_address=True
with socketserver.ThreadingTCPServer(('127.0.0.1',int(sys.argv[1])),H) as s: s.serve_forever()
