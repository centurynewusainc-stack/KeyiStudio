"""Per-login manual launcher, binding exclusively to the local computer."""
import json, os, plistlib, shutil, subprocess, sys, time
from pathlib import Path
from urllib.request import build_opener, ProxyHandler

BASE = Path(__file__).resolve().parents[1]
HOME = Path.home()
RUN = HOME/'Library/Application Support/KeyiStudio'
LABEL = 'local.keyistudio.personal'
PLIST = RUN/(LABEL+'.plist')
DOMAIN = 'gui/' + str(os.getuid())
TARGET = DOMAIN+'/'+LABEL
URL = 'http://127.0.0.1:8796/'
os.umask(0o077)

def ctl(*args):
    return subprocess.run(['/bin/launchctl',*map(str,args)],capture_output=True,text=True)
def online():
    try:
        with build_opener(ProxyHandler({})).open(URL+'health',timeout=1) as r:
            return r.status==200 and json.load(r)=={'app':'keyi-studio','api':1}
    except Exception:return False

def main():
    if len(sys.argv)>1 and sys.argv[1]=='stop':
        if ctl('print',TARGET).returncode!=0:
            print('可易当前未启动。');return
        if ctl('bootout',TARGET).returncode:sys.exit('未能停止可易本机服务。')
        print('可易已关闭。已保存的记录会保留。');return
    if not online():
        if ctl('print',TARGET).returncode==0:sys.exit('已注册的查看服务未就绪。请先停止可易，再重新打开。')
        node=next((x for x in [HOME/'.local/bin/node',Path('/opt/homebrew/bin/node'),Path(shutil.which('node') or '/nonexistent')] if x.is_file()),None)
        if not node:sys.exit('需要 Node.js 22.13 或更新版本。')
        if RUN.is_symlink() or PLIST.is_symlink():sys.exit('请检查可易数据目录。')
        RUN.mkdir(mode=0o700,parents=True,exist_ok=True)
        data=dict(Label=LABEL,RunAtLoad=True,KeepAlive=False,ProgramArguments=[str(node),str(BASE/'server.mjs')],
                  WorkingDirectory=str(BASE),EnvironmentVariables=dict(KEYI_DATA_DIR=str(RUN),KEYI_PORT='8796'),
                  StandardErrorPath=str(RUN/'service.log'),Umask=63,ProcessType='Background')
        PLIST.write_bytes(plistlib.dumps(data))
        if ctl('bootstrap',DOMAIN,PLIST).returncode:sys.exit('未能启动可易。请检查当前 Mac 登录会话。')
        for _ in range(35):
            if online():break
            time.sleep(0.15)
        else:
            ctl('bootout',TARGET)
            sys.exit('可易未就绪，请检查端口 8796 是否被其他程序占用。')
    print('可易 · 本机查看  '+URL)
    if '--no-open' not in sys.argv:subprocess.run(['/usr/bin/open',URL],check=True)
if __name__=='__main__':main()
